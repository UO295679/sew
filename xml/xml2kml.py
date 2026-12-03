import xml.etree.ElementTree as ET
from xml.sax.saxutils import escape


class Kml:
    """Escribe las partes de un archivo KML (generación basada en plantillas)."""

    def __init__(self, archivo):
        self.archivo = archivo
        self.fichero = None

    def abrir(self):
        self.fichero = open(self.archivo, 'w', encoding='utf-8')

    def cerrar(self):
        self.fichero.close()

    def escribir_prologo(self, nombre):
        self.fichero.write(f"""<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>{escape(nombre)}</name>
""")
        self.escribir_estilo("redLine", None, None, linea=True)
        self.escribir_estilo("redPin", "red", 1.1)
        self.escribir_estilo("greenPin", "grn", 1.1)
        self.escribir_estilo("bluePin", "blue", 1.1)
        self.escribir_estilo("yellowPin", "ylw", 0.9)

    def escribir_estilo(self, identificador, color, escala, linea=False):
        if linea:
            self.fichero.write(f"""
    <Style id="{identificador}">
      <LineStyle>
        <color>ff0000ff</color>
        <width>4</width>
      </LineStyle>
    </Style>
""")
        else:
            self.fichero.write(f"""
    <Style id="{identificador}">
      <IconStyle>
        <scale>{escala}</scale>
        <Icon>
          <href>http://maps.google.com/mapfiles/kml/pushpin/{color}-pushpin.png</href>
        </Icon>
      </IconStyle>
    </Style>
""")

    def escribir_linea(self, nombre, coordenadas):
        coords = "\n          ".join(coordenadas)
        self.fichero.write(f"""
    <Placemark>
      <name>{escape(nombre)}</name>
      <styleUrl>#redLine</styleUrl>
      <LineString>
        <altitudeMode>relativeToGround</altitudeMode>
        <coordinates>
          {coords}
        </coordinates>
      </LineString>
    </Placemark>
""")

    def escribir_punto(self, nombre, estilo, coordenadas):
        self.fichero.write(f"""
    <Placemark>
      <name>{escape(nombre)}</name>
      <styleUrl>#{estilo}</styleUrl>
      <Point>
        <coordinates>{coordenadas}</coordinates>
      </Point>
    </Placemark>
""")

    def escribir_epilogo(self):
        self.fichero.write("""  </Document>
</kml>
""")


class Xml2Kml:
    """Lee etapaEsquema.xml (árbol DOM + XPath) y genera etapa.kml."""

    NS = {'ns': 'http://www.uniovi.es'}
    DESPLAZAMIENTO_SPRINT = 0.00010   # ~10 m para no solapar el sprint con la Meta
    ALTURA_LINEA = 40                 # m sobre el suelo: evita que el terreno/edificios 3D tapen la línea

    def __init__(self, archivo_xml, archivo_kml):
        self.archivo_xml = archivo_xml
        self.kml = Kml(archivo_kml)
        self.raiz = None

    # ---------- Lectura del árbol DOM con XPath ----------
    def leer_xml(self):
        self.raiz = ET.parse(self.archivo_xml).getroot()

    def texto_xpath(self, nodo, xpath):
        """Devuelve el texto del primer nodo que cumple la expresión XPath (o None)."""
        elemento = nodo.find(xpath, self.NS)
        if elemento is None or elemento.text is None:
            return None
        return elemento.text.strip()

    def obtener_coordenadas(self, nodo):
        """Devuelve (lon, lat, alt) como strings, usando XPath."""
        lon = self.texto_xpath(nodo, 'ns:coordenadas/ns:longitudGeografica')
        lat = self.texto_xpath(nodo, 'ns:coordenadas/ns:latitud')
        alt = self.texto_xpath(nodo, 'ns:coordenadas/ns:altitud')
        return lon, lat, alt

    @staticmethod
    def a_cadena(lon, lat, alt):
        return f"{lon},{lat},{alt}"

    @staticmethod
    def con_altura(coord, altura):
        lon, lat, _ = coord.split(',')
        return f"{lon},{lat},{altura}"

    def extraer_salida(self):
        salida = self.raiz.find('ns:salida', self.NS)
        lugar = self.texto_xpath(salida, 'ns:lugar')
        lon, lat, alt = self.obtener_coordenadas(salida)
        return lugar, self.a_cadena(lon, lat, alt)

    def extraer_llegada(self):
        llegada = self.raiz.find('ns:llegada', self.NS)
        lugar = self.texto_xpath(llegada, 'ns:lugar')
        km = self.texto_xpath(self.raiz, 'ns:longitud')
        lon, lat, alt = self.obtener_coordenadas(llegada)
        return lugar, km, self.a_cadena(lon, lat, alt)

    def extraer_hitos(self):
        """Hitos (puertos, sprints y puntos anónimos) ordenados por kilómetro."""
        hitos = []
        for hito in self.raiz.findall('ns:hitos/*', self.NS):
            tipo = hito.tag.split('}')[1]
            nombre = self.texto_xpath(hito, 'ns:nombre')
            km = self.texto_xpath(hito, 'ns:distanciaDesdeSalida')
            lon, lat, alt = self.obtener_coordenadas(hito)
            hitos.append({'tipo': tipo, 'nombre': nombre, 'km': km,
                          'lon': lon, 'lat': lat, 'alt': alt})
        hitos.sort(key=lambda h: float(h['km']) if h['km'] else 0.0)
        return hitos

    # ---------- Construcción de los Placemark ----------
    def titulo_y_estilo(self, hito):
        km = hito['km']
        nombre = hito['nombre']
        if hito['tipo'] == 'puertoMontana':
            return f"Puerto: {nombre} (KM {km})", 'greenPin'
        if hito['tipo'] in ('sprintIntermedio', 'sprintBonificado'):
            return f"Sprint: {nombre} (KM {km})", 'bluePin'
        # puntoAnonimo: con nombre (si lo tiene) y siempre con el KM
        if nombre:
            return f"{nombre} (KM {km})", 'yellowPin'
        return f"KM {km}", 'yellowPin'

    def coordenadas_marca(self, hito):
        lat = float(hito['lat'])
        if hito['tipo'] in ('sprintIntermedio', 'sprintBonificado'):
            lat += self.DESPLAZAMIENTO_SPRINT
        return self.a_cadena(hito['lon'], lat, hito['alt'])

    # ---------- Generación del archivo ----------
    def generar(self):
        self.leer_xml()
        nombre_etapa = self.texto_xpath(self.raiz, 'ns:nombre')
        lugar_salida, coord_salida = self.extraer_salida()
        hitos = self.extraer_hitos()
        lugar_meta, km_meta, coord_meta = self.extraer_llegada()

        # Trazado: salida -> hitos (por km) -> meta
        a = self.ALTURA_LINEA
        linea = [self.con_altura(coord_salida, a)]
        linea += [self.a_cadena(h['lon'], h['lat'], a) for h in hitos]
        linea.append(self.con_altura(coord_meta, a))

        self.kml.abrir()
        self.kml.escribir_prologo(nombre_etapa)
        self.kml.escribir_linea('Ruta de la Etapa', linea)
        self.kml.escribir_punto(f"Salida: {lugar_salida} (KM 0)", 'redPin', coord_salida)
        for hito in hitos:
            titulo, estilo = self.titulo_y_estilo(hito)
            self.kml.escribir_punto(titulo, estilo, self.coordenadas_marca(hito))
        self.kml.escribir_punto(f"Meta: {lugar_meta} (KM {km_meta})", 'redPin', coord_meta)
        self.kml.escribir_epilogo()
        self.kml.cerrar()
        print(f"Archivo KML generado con éxito: {self.kml.archivo}")


def main():
    Xml2Kml('etapaEsquema.xml', 'etapa.kml').generar()


if __name__ == '__main__':
    main()