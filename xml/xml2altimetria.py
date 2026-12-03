import xml.etree.ElementTree as ET


class Altimetria:
    """Genera el perfil altimetrico de una etapa en formato SVG."""

    def __init__(self, archivo_xml, archivo_svg):
        self.archivo_xml = archivo_xml
        self.archivo_svg = archivo_svg
        self.ns = {'ns': 'http://www.uniovi.es'}

        self.ancho = 1500
        self.alto = 700

        # Margenes del dibujo. Se reserva espacio para las etiquetas verticales.
        self.margen_izquierdo = 85
        self.margen_derecho = 55
        self.margen_superior = 185
        self.margen_inferior = 175

        self.puntos = []
        self.hitos = []
        self.puntos_anonimos_con_nombre = []
        self.lugar_salida = "Salida"
        self.lugar_llegada = "Meta"
        self.desnivel_positivo = 0
        self.distancia_total = 0
        self.altitud_minima = 0
        self.altitud_maxima = 0

    def leer_xml(self):
        """Lee el XML y obtiene los datos mediante expresiones XPath."""

        arbol = ET.parse(self.archivo_xml)
        raiz = arbol.getroot()

        # Datos generales de la etapa.
        longitud = raiz.find('./ns:longitud', self.ns)
        desnivel = raiz.find('./ns:desnivel', self.ns)

        if longitud is not None:
            self.distancia_total = float(longitud.text)

        if desnivel is not None:
            self.desnivel_positivo = float(desnivel.text)

        # Salida.
        salida = raiz.find('./ns:salida', self.ns)
        if salida is not None:
            lugar = salida.find('./ns:lugar', self.ns)
            altitud = salida.find('./ns:coordenadas/ns:altitud', self.ns)

            if lugar is not None:
                self.lugar_salida = lugar.text

            if altitud is not None:
                self.puntos.append({
                    'distancia': 0.0,
                    'altitud': float(altitud.text),
                    'tipo': 'salida',
                    'nombre': self.lugar_salida
                })

        # Hitos: sprints, puertos y puntos anonimos.
        elementos_hitos = raiz.findall('./ns:hitos/*', self.ns)

        for elemento in elementos_hitos:
            distancia = elemento.find('./ns:distanciaDesdeSalida', self.ns)
            altitud = elemento.find('./ns:coordenadas/ns:altitud', self.ns)
            nombre = elemento.find('./ns:nombre', self.ns)

            if distancia is None or altitud is None:
                continue

            tipo = elemento.tag.split('}')[-1]

            nombre_hito = nombre.text.strip() if nombre is not None and nombre.text else ''
            tiene_nombre_explicito = bool(nombre_hito)

            # Los puntos anonimos del XML no tienen nombre actualmente.
            if tipo == 'puntoAnonimo' and not nombre_hito:
                nombre_hito = 'Punto km ' + str(float(distancia.text))

            punto = {
                'distancia': float(distancia.text),
                'altitud': float(altitud.text),
                'tipo': tipo,
                'nombre': nombre_hito
            }

            self.puntos.append(punto)

            if tipo != 'puntoAnonimo':
                self.hitos.append(punto)
            elif tiene_nombre_explicito:
                self.puntos_anonimos_con_nombre.append(punto)

        # Llegada.
        llegada = raiz.find('./ns:llegada', self.ns)
        if llegada is not None:
            lugar = llegada.find('./ns:lugar', self.ns)
            altitud = llegada.find('./ns:coordenadas/ns:altitud', self.ns)

            if lugar is not None:
                self.lugar_llegada = lugar.text

            if altitud is not None:
                self.puntos.append({
                    'distancia': self.distancia_total,
                    'altitud': float(altitud.text),
                    'tipo': 'llegada',
                    'nombre': self.lugar_llegada
                })

        # Ordenar todos los puntos por distancia.
        self.puntos.sort(key=lambda punto: punto['distancia'])

        if not self.puntos:
            raise ValueError("El XML no contiene puntos con distancia y altitud.")

        self.altitud_minima = min(p['altitud'] for p in self.puntos)
        self.altitud_maxima = max(p['altitud'] for p in self.puntos)

        # Evitar una escala vertical de rango cero.
        if self.altitud_minima == self.altitud_maxima:
            self.altitud_minima -= 10
            self.altitud_maxima += 10

        # Añadir un pequeño margen vertical para que el perfil no toque los bordes.
        margen_altitud = max(20, (self.altitud_maxima - self.altitud_minima) * 0.12)
        self.altitud_minima -= margen_altitud
        self.altitud_maxima += margen_altitud

    def convertir_x(self, distancia):
        """Convierte una distancia en km a una coordenada X del SVG."""

        ancho_util = self.ancho - self.margen_izquierdo - self.margen_derecho
        return self.margen_izquierdo + (distancia / self.distancia_total) * ancho_util

    def convertir_y(self, altitud):
        """Convierte una altitud en metros a una coordenada Y del SVG."""

        alto_util = self.alto - self.margen_superior - self.margen_inferior
        rango = self.altitud_maxima - self.altitud_minima

        return self.margen_superior + (
            (self.altitud_maxima - altitud) / rango
        ) * alto_util

    def escribir_cabecera(self, archivo):
        """Escribe la cabecera y el fondo del documento SVG."""

        archivo.write(
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            f'<svg xmlns="http://www.w3.org/2000/svg" '
            f'width="{self.ancho}" height="{self.alto}" '
            f'viewBox="0 0 {self.ancho} {self.alto}">\n'
        )

        archivo.write('  <rect width="100%" height="100%" fill="white"/>\n')
        archivo.write(
            '  <style>\n'
            '    text { font-family: Arial, sans-serif; fill: #222; }\n'
            '    .eje { stroke: #333; stroke-width: 1.5; }\n'
            '    .rejilla { stroke: #cccccc; stroke-width: 0.8; '
            'stroke-dasharray: 3,4; }\n'
            '    .etiqueta { font-size: 12px; }\n'
            '    .hito { font-size: 11px; }\n'
            '  </style>\n'
        )

    def dibujar_escalas(self, archivo):
        """Dibuja los ejes, las marcas y los valores de las escalas."""

        x_inicio = self.margen_izquierdo
        x_final = self.ancho - self.margen_derecho
        y_inicio = self.margen_superior
        y_base = self.alto - self.margen_inferior

        # Ejes horizontal y vertical.
        archivo.write(
            f'<line class="eje" x1="{x_inicio}" y1="{y_base}" '
            f'x2="{x_final}" y2="{y_base}"/>\n'
        )
        archivo.write(
            f'<line class="eje" x1="{x_inicio}" y1="{y_inicio}" '
            f'x2="{x_inicio}" y2="{y_base}"/>\n'
        )

        # Escala horizontal: una marca cada 10 km.
        paso_km = 10
        distancia = 0

        while distancia <= self.distancia_total:
            x = self.convertir_x(distancia)

            archivo.write(
                f'<line class="rejilla" x1="{x:.2f}" y1="{y_inicio}" '
                f'x2="{x:.2f}" y2="{y_base}"/>\n'
            )
            archivo.write(
                f'<line class="eje" x1="{x:.2f}" y1="{y_base}" '
                f'x2="{x:.2f}" y2="{y_base + 6}"/>\n'
            )
            archivo.write(
                f'<text class="etiqueta" x="{x:.2f}" y="{y_base + 23}" '
                f'text-anchor="middle">{distancia}</text>\n'
            )
            distancia += paso_km

        # Asegurar que aparece tambien la distancia final.
        if self.distancia_total % paso_km != 0:
            x = self.convertir_x(self.distancia_total)
            archivo.write(
                f'<line class="eje" x1="{x:.2f}" y1="{y_base}" '
                f'x2="{x:.2f}" y2="{y_base + 6}"/>\n'
            )
            archivo.write(
                f'<text class="etiqueta" x="{x:.2f}" y="{y_base + 23}" '
                f'text-anchor="middle">{self.distancia_total:g}</text>\n'
            )

        archivo.write(
            f'<text x="{(x_inicio + x_final) / 2:.2f}" '
            f'y="{y_base + 48}" text-anchor="middle" '
            f'font-size="14" font-weight="bold">Distancia (km)</text>\n'
        )

        # Escala vertical: marcas cada 50 metros.
        paso_metros = 50
        primer_valor = int(self.altitud_minima // paso_metros) * paso_metros
        ultimo_valor = int(self.altitud_maxima // paso_metros + 1) * paso_metros

        for metros in range(primer_valor, ultimo_valor + 1, paso_metros):
            if metros < self.altitud_minima or metros > self.altitud_maxima:
                continue

            y = self.convertir_y(metros)

            archivo.write(
                f'<line class="rejilla" x1="{x_inicio}" y1="{y:.2f}" '
                f'x2="{x_final}" y2="{y:.2f}"/>\n'
            )
            archivo.write(
                f'<line class="eje" x1="{x_inicio - 6}" y1="{y:.2f}" '
                f'x2="{x_inicio}" y2="{y:.2f}"/>\n'
            )
            archivo.write(
                f'<text class="etiqueta" x="{x_inicio - 12}" y="{y + 4:.2f}" '
                f'text-anchor="end">{metros}</text>\n'
            )

        archivo.write(
            f'<text x="25" y="{(y_inicio + y_base) / 2:.2f}" '
            f'text-anchor="middle" font-size="14" font-weight="bold" '
            f'transform="rotate(-90 25 {(y_inicio + y_base) / 2:.2f})">'
            'Altitud (m)</text>\n'
        )

    def dibujar_perfil(self, archivo):
        """Dibuja la polilinea cerrada y rellena de rojo."""

        coordenadas = []

        for punto in self.puntos:
            x = self.convertir_x(punto['distancia'])
            y = self.convertir_y(punto['altitud'])
            coordenadas.append((x, y))

        # Se cierra el perfil sobre la linea base para crear el efecto suelo.
        y_base = self.alto - self.margen_inferior
        puntos_svg = [f'{x:.2f},{y:.2f}' for x, y in coordenadas]
        puntos_svg.append(f'{coordenadas[-1][0]:.2f},{y_base:.2f}')
        puntos_svg.append(f'{coordenadas[0][0]:.2f},{y_base:.2f}')

        archivo.write(
            '<polygon points="' + ' '.join(puntos_svg) + '" '
            'fill="#d71920" stroke="#b5121b" stroke-width="1.5"/>\n'
        )

    def dibujar_icono(self, archivo, x, y, tipo):
        """Dibuja un icono sencillo segun el tipo de hito."""

        if tipo == 'sprintIntermedio':
            color = '#168ac4'
            letra = 'S'
        elif tipo == 'puertoMontana':
            color = '#78a92f'
            letra = 'M'
        else:
            color = '#777777'
            letra = '•'

        archivo.write(
            f'<circle cx="{x:.2f}" cy="{y:.2f}" r="11" fill="{color}"/>\n'
        )
        archivo.write(
            f'<text x="{x:.2f}" y="{y + 4:.2f}" text-anchor="middle" '
            f'font-size="12" font-weight="bold" fill="white" '
            f'style="fill:white">{letra}</text>\n'
        )

    def dibujar_hitos(self, archivo):
        """Dibuja los hitos con iconos y nombres en vertical."""

        for indice, hito in enumerate(self.hitos):
            x = self.convertir_x(hito['distancia'])
            y_perfil = self.convertir_y(hito['altitud'])

            # Posicion del icono en la parte superior.
            y_icono = 48

            # Linea vertical desde el icono hasta el perfil.
            archivo.write(
                f'<line x1="{x:.2f}" y1="{y_icono + 12}" '
                f'x2="{x:.2f}" y2="{y_perfil:.2f}" '
                f'stroke="#777" stroke-width="0.8"/>\n'
            )

            # Dibujar el icono correspondiente.
            self.dibujar_icono(archivo, x, y_icono, hito['tipo'])

            # Nombre del hito.
            nombre = hito['nombre'] or hito['tipo']

            nombre = (nombre.replace('&', '&amp;')
                            .replace('<', '&lt;')
                            .replace('>', '&gt;'))

            # Colocar el texto en vertical.
            if x < self.ancho / 2:
                tx = x + 16
            else:
                tx = x - 16

            ty = 170

            archivo.write(
                f'<text class="hito" x="{tx:.2f}" y="{ty}" '
                f'text-anchor="end" '
                f'transform="rotate(-90 {tx:.2f} {ty})">'
                f'{nombre}</text>\n'
            )

    def dibujar_puntos_anonimos_con_nombre(self, archivo):
        """Representa los puntos anonimos con nombre igual que los hitos:
        linea vertical hasta el perfil y nombre en vertical a su lado."""

        # Mismas posiciones que en dibujar_hitos: el nombre empieza en ty
        # y se extiende hacia abajo, junto a la linea.
        y_linea = 165
        ty = 170

        for punto in self.puntos_anonimos_con_nombre:
            x = self.convertir_x(punto['distancia'])
            y = self.convertir_y(punto['altitud'])

            # Linea vertical desde la parte superior hasta el perfil.
            archivo.write(
                f'<line x1="{x:.2f}" y1="{y_linea}" '
                f'x2="{x:.2f}" y2="{y:.2f}" '
                f'stroke="#777" stroke-width="0.8"/>\n'
            )
            # Punto sobre el perfil.
            archivo.write(
                f'<circle cx="{x:.2f}" cy="{y:.2f}" r="3" fill="#555"/>\n'
            )

            nombre = (punto['nombre'].replace('&', '&amp;')
                                    .replace('<', '&lt;')
                                    .replace('>', '&gt;'))

            # Texto a un lado de la linea (igual que el sprint).
            if x < self.ancho / 2:
                tx = x + 16
            else:
                tx = x - 16

            archivo.write(
                f'<text class="hito" x="{tx:.2f}" y="{ty}" '
                f'text-anchor="end" '
                f'transform="rotate(-90 {tx:.2f} {ty})">'
                f'{nombre}</text>\n'
            )

    def dibujar_salida_meta(self, archivo):
        """Escribe los nombres de salida y meta en los extremos."""

        y_base = self.alto - self.margen_inferior

        salida = self.puntos[0]
        llegada = self.puntos[-1]

        for punto, texto in (
            (salida, self.lugar_salida),
            (llegada, self.lugar_llegada)
        ):

            x = self.convertir_x(punto['distancia'])
            y = self.convertir_y(punto['altitud'])

            # Linea vertical hasta el eje horizontal.
            archivo.write(
                f'<line x1="{x:.2f}" y1="{y:.2f}" '
                f'x2="{x:.2f}" y2="{y_base}" '
                f'stroke="#333" stroke-width="1"/>\n'
            )

            texto = (texto.replace('&', '&amp;')
                          .replace('<', '&lt;')
                          .replace('>', '&gt;'))

            if punto['tipo'] == 'salida':
                tx = x + 18
            else:
                tx = x - 18

            # Colocar las etiquetas debajo del eje X.
            ty = y_base + 28

            archivo.write(
                f'<text x="{tx:.2f}" y="{ty}" '
                f'font-size="12" font-weight="bold" '
                f'text-anchor="end" '
                f'transform="rotate(-90 {tx:.2f} {ty})">'
                f'{texto}</text>\n'
            )

    def dibujar_desnivel(self, archivo):
        """Escribe el desnivel positivo de la etapa en horizontal."""

        texto = f'Desnivel positivo: {self.desnivel_positivo:g} m'

        archivo.write(
            f'<text x="{self.ancho / 2}" y="{self.alto - 20}" '
            f'text-anchor="middle" font-size="16" font-weight="bold">'
            f'{texto}</text>\n'
        )

    def generar(self):
        """Genera el documento SVG completo."""

        self.leer_xml()

        with open(self.archivo_svg, 'w', encoding='utf-8') as archivo:
            self.escribir_cabecera(archivo)
            self.dibujar_escalas(archivo)
            self.dibujar_perfil(archivo)
            self.dibujar_hitos(archivo)
            self.dibujar_puntos_anonimos_con_nombre(archivo)
            self.dibujar_salida_meta(archivo)
            self.dibujar_desnivel(archivo)
            archivo.write('</svg>\n')

        print(f'Archivo SVG generado correctamente: {self.archivo_svg}')


if __name__ == '__main__':
    programa = Altimetria('etapaEsquema.xml', 'altimetria.svg')
    programa.generar()