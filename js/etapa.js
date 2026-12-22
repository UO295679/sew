"use strict";
class Etapa {

    constructor() {
        this.xml = null;

        $("input[type='file']").on("change", (evento) => {
            this.cargarArchivo(evento);
        });
    }

    cargarArchivo(evento) {
        const archivo = evento.target.files[0];

        if (!archivo) {
            return;
        }

        const lector = new FileReader();

        lector.onload = () => {
            const parser = new DOMParser();

            this.xml = parser.parseFromString(
                lector.result,
                "application/xml"
            );

            if (this.xml.querySelector("parsererror")) {
                console.error("Error al leer el archivo XML.");
                return;
            }

            this.procesarXML();
        };

        lector.onerror = () => {
            console.error("No se pudo leer el archivo XML.");
        };

        lector.readAsText(archivo);
    }

    // teniendo en cuenta el espacio de nombres

    obtenerElementos(nombre, elemento = this.xml) {
        return Array.from(
            elemento.getElementsByTagNameNS("*", nombre)
        );
    }

    obtenerTexto(nombre, elemento = this.xml) {
        const resultado = this.obtenerElementos(nombre, elemento);

        if (resultado.length > 0) {
            return resultado[0].textContent.trim();
        }

        return "";
    }

    obtenerCoordenadas(elemento) {
        const coordenadas = elemento.getElementsByTagNameNS(
            "*",
            "coordenadas"
        )[0];

        if (!coordenadas) {
            return null;
        }

        return {
            longitud: this.obtenerTexto(
                "longitudGeografica",
                coordenadas
            ),
            latitud: this.obtenerTexto(
                "latitud",
                coordenadas
            ),
            altitud: this.obtenerTexto(
                "altitud",
                coordenadas
            )
        };
    }

    procesarXML() {
        this.actualizarTitulo();
        this.generarInformacionGeneral();
        this.generarClasificaciones();
        this.generarMultimedia();
        this.generarAltimetria();

        const cargadorKML = new CargadorKML();
        cargadorKML.leerArchivoKML();

        this.limpiarSelector();
    }

    actualizarTitulo() {
        const numero = this.obtenerTexto("numero");
        const salida = this.obtenerTexto(
            "lugar",
            this.obtenerElementos("salida")[0]
        );
        const llegada = this.obtenerTexto(
            "lugar",
            this.obtenerElementos("llegada")[0]
        );
        const fecha = this.obtenerTexto("fecha");

        $("h2").first().text(
            "Etapa " + numero + ": " +
            salida + " a " + llegada +
            " (" + fecha + ")"
        );
    }

    generarInformacionGeneral() {
        const seccion = $("<section></section>");
        seccion.append(
            $("<h3></h3>").text("Datos")
        );

        const lista = $("<ul></ul>");

        const datos = [
            ["Longitud", this.obtenerTexto("longitud") + " km"],
            ["Desnivel", this.obtenerTexto("desnivel") + " m"],
            ["Tiempo del ganador", this.obtenerTexto("tiempoGanador")],
            ["Velocidad media", this.obtenerTexto("velocidadMedia") + " km/h"],
            ["Tipo de etapa", this.obtenerTexto("tipo")]
        ];

        const salida = this.obtenerElementos("salida")[0];
        const llegada = this.obtenerElementos("llegada")[0];

        const coordenadasSalida = this.obtenerCoordenadas(salida);
        const coordenadasLlegada = this.obtenerCoordenadas(llegada);

        datos.push([
            "Coordenadas de salida",
            coordenadasSalida.longitud + ", " +
            coordenadasSalida.latitud + ", " +
            coordenadasSalida.altitud + " m"
        ]);

        datos.push([
            "Coordenadas de llegada",
            coordenadasLlegada.longitud + ", " +
            coordenadasLlegada.latitud + ", " +
            coordenadasLlegada.altitud + " m"
        ]);

        datos.forEach(dato => {
            const elemento = $("<li></li>");
            elemento.text(dato[0] + ": " + dato[1]);
            lista.append(elemento);
        });

        seccion.append(lista);

        seccion.append(
            $("<h4></h4>").text("Referencias")
        );

        const listaReferencias = $("<ul></ul>");

        const referencias = this.obtenerElementos("referencia");

        referencias.forEach(referencia => {
            const url = referencia.textContent.trim();

            const enlace = $("<a></a>")
                .attr("href", url)
                .attr("target", "_blank")
                .text(url);

            listaReferencias.append(
                $("<li></li>").append(enlace)
            );
        });

        seccion.append(listaReferencias);

        $("main").append(seccion);
    }

    generarClasificaciones() {
        const seccion = $("<section></section>");

        seccion.append(
            $("<h3></h3>").text("Clasificaciones")
        );

        const tipos = [
            {
                nombre: "Clasificación de la etapa",
                elemento: "clasificacionEtapa",
                tipo: "corredor"
            },
            {
                nombre: "Clasificación general",
                elemento: "clasificacionGeneral",
                tipo: "corredor"
            },
            {
                nombre: "Clasificación general por equipos",
                elemento: "clasificacionEquipos",
                tipo: "equipo"
            }
        ];

        tipos.forEach(clasificacion => {
            const contenedor = this.obtenerElementos(
                clasificacion.elemento
            )[0];

            if (!contenedor) {
                return;
            }

            seccion.append(
                $("<h4></h4>").text(clasificacion.nombre)
            );

            const lista = $("<ol></ol>");

            const participantes = Array.from(
                contenedor.children
            ).filter(elemento =>
                elemento.localName === clasificacion.tipo
            );

            participantes.forEach(participante => {
                const posicion = participante.getAttribute("posicion");
                const nombre = this.obtenerTexto(
                    "nombre",
                    participante
                );

                const tiempo = this.obtenerTexto(
                    "tiempo",
                    participante
                );

                const diferencia = this.obtenerTexto(
                    "diferencia",
                    participante
                );

                const elemento = $("<li></li>");

                elemento.text(nombre);

                if (clasificacion.tipo === "corredor") {
                    const equipo = this.obtenerTexto(
                        "equipoCorredor",
                        participante
                    );

                    elemento.append(
                        document.createTextNode(
                            " - " + equipo
                        )
                    );
                }

                elemento.append(
                    document.createTextNode(
                        " - Tiempo: " + tiempo +
                        " - Diferencia: " + diferencia
                    )
                );

                lista.append(elemento);
            });

            seccion.append(lista);
        });

        $("main").append(seccion);
    }

    generarMultimedia() {
        const seccion = $("<section></section>");

        seccion.append(
            $("<h3></h3>").text("Multimedia")
        );

        // Fotografías

        const fotografias = this.obtenerElementos("fotografia");

        fotografias.forEach(fotografia => {
            const imagen = $("<img></img>")
                .attr("src", fotografia.getAttribute("archivo"))
                .attr("alt", fotografia.textContent.trim())
                .attr("loading", "lazy");

            seccion.append(imagen);
        });

        // Vídeos

        const videos = this.obtenerElementos("video");

        videos.forEach(video => {
            const elementoVideo = $("<video></video>")
                .attr("controls", "");

            const fuente = $("<source></source>")
                .attr("src", video.getAttribute("archivo"))
                .attr("type", "video/mp4");

            elementoVideo.append(fuente);

            seccion.append(
                $("<h4></h4>").text(video.textContent.trim())
            );

            seccion.append(elementoVideo);
        });

        // Sonidos

        const sonidos = this.obtenerElementos("sonido");

        sonidos.forEach(sonido => {
            const elementoAudio = $("<audio></audio>")
                .attr("controls", "");

            const fuente = $("<source></source>")
                .attr("src", sonido.getAttribute("archivo"))
                .attr("type", "audio/mpeg");

            elementoAudio.append(fuente);

            seccion.append(
                $("<h4></h4>").text(sonido.textContent.trim())
            );

            seccion.append(elementoAudio);
        });

        $("main").append(seccion);
    }

    generarAltimetria() {
        const seccion = $("<section></section>");

        seccion.append(
            $("<h3></h3>").text("Altimetría")
        );

        const imagen = $("<img></img>")
            .attr("src", "xml/altimetria.svg?t=" + Date.now())
            .attr("alt", "Gráfico de altimetría de la etapa 21");

        seccion.append(imagen);

        $("main").append(seccion);
    }

    limpiarSelector() {
        $("label[for='archivoXML']").remove();
        $("input[type='file']").remove();
    }
}


class CargadorKML {

    constructor() {
        this.ruta_kml = "xml/etapa.kml";
        this.xml = null;
        this.puntos_kml = [];
        this.salida = null;
        this.mapa = null;
    }

    leerArchivoKML() {
        fetch(this.ruta_kml + "?t=" + Date.now())
            .then(respuesta => {
                if (!respuesta.ok) {
                    throw new Error(
                        "No se pudo cargar el archivo KML"
                    );
                }

                return respuesta.text();
            })
            .then(contenido => {
                const parser = new DOMParser();

                this.xml = parser.parseFromString(
                    contenido,
                    "application/xml"
                );

                if (this.xml.querySelector("parsererror")) {
                    throw new Error("Error al procesar el KML");
                }

                this.procesarArchivoKML();
                this.insertarCapaKML();
            })
            .catch(error => {
                console.error("Error al cargar el KML:", error);
            });
    }

    procesarArchivoKML() {
        const marcas = Array.from(
            this.xml.getElementsByTagNameNS("*", "Placemark")
        );

        marcas.forEach(marca => {
            const nombreElemento = marca.getElementsByTagNameNS(
                "*",
                "name"
            )[0];

            const nombre = nombreElemento
                ? nombreElemento.textContent.trim()
                : "";

            const coordenadasPunto = marca.getElementsByTagNameNS(
                "*",
                "Point"
            );

            // Obtener el punto de salida

            if (
                nombre.toLowerCase().includes("salida") &&
                coordenadasPunto.length > 0
            ) {
                const coordenadas = coordenadasPunto[0]
                    .getElementsByTagNameNS("*", "coordinates")[0];

                if (coordenadas) {
                    const valores = coordenadas.textContent
                        .trim()
                        .split(",");

                    this.salida = {
                        longitud: parseFloat(valores[0]),
                        latitud: parseFloat(valores[1])
                    };
                }
            }

            // Obtener los puntos de los marcadores

            if (coordenadasPunto.length > 0) {
                const coordenadas = coordenadasPunto[0]
                    .getElementsByTagNameNS("*", "coordinates")[0];

                if (coordenadas) {
                    const valores = coordenadas.textContent
                        .trim()
                        .split(",");

                    this.puntos_kml.push({
                        longitud: parseFloat(valores[0]),
                        latitud: parseFloat(valores[1])
                    });
                }
            }
        });

        // Obtener los puntos de la línea del recorrido

        const lineas = Array.from(
            this.xml.getElementsByTagNameNS("*", "LineString")
        );

        if (lineas.length > 0) {
            this.puntos_kml = [];

            lineas.forEach(linea => {
                const coordenadas = linea.getElementsByTagNameNS(
                    "*",
                    "coordinates"
                )[0];

                if (coordenadas) {
                    const puntos = coordenadas.textContent.trim().split(
                        /\s+/
                    );

                    puntos.forEach(punto => {
                        const valores = punto.split(",");

                        if (valores.length >= 2) {
                            this.puntos_kml.push({
                                longitud: parseFloat(valores[0]),
                                latitud: parseFloat(valores[1])
                            });
                        }
                    });
                }
            });
        }

        if (!this.salida && this.puntos_kml.length > 0) {
            this.salida = this.puntos_kml[0];
        }
    }

    insertarCapaKML() {
        if (this.puntos_kml.length === 0 || !this.salida) {
            console.error("No hay puntos suficientes para mostrar el mapa.");
            return;
        }

        const main = document.querySelector("main");

        const seccionMapa = document.createElement("section");

        const encabezado = document.createElement("h3");
        encabezado.textContent = "Mapa dinámico";

        // Crear el div del mapa desde JavaScript

        const contenedorMapa = document.createElement("div");

        seccionMapa.appendChild(encabezado);
        seccionMapa.appendChild(contenedorMapa);
        main.appendChild(seccionMapa);

        // Crear el mapa Leaflet

        this.mapa = L.map(contenedorMapa);

        L.tileLayer(
            "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
            {
                attribution:
                    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            }
        ).addTo(this.mapa);

        // Convertir las coordenadas KML a coordenadas Leaflet

        const puntos = this.puntos_kml.map(punto => [
            punto.latitud,
            punto.longitud
        ]);

        // Dibujar el recorrido

        const recorrido = L.polyline(
            puntos,
            {
                color: "red",
                weight: 4
            }
        ).addTo(this.mapa);

        // Colocar el marcador de salida

        L.marker([
            this.salida.latitud,
            this.salida.longitud
        ])
            .addTo(this.mapa)
            .bindPopup("Salida de la etapa 21");

        // Ajustar el mapa para mostrar todo el recorrido

        this.mapa.fitBounds(recorrido.getBounds());
    }
}

$(document).ready(function() {
    const etapa = new Etapa();
});
