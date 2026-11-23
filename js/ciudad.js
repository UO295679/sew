class Ciudad {
    constructor(nombre, pais, gentilicio) {
        this.nombre = nombre;
        this.pais = pais;
        this.gentilicio = gentilicio;
        this.poblacion = 0;
        this.coordenadas = "";
    }

    rellenarAtributos() {
        this.poblacion = 235294;
        this.coordenadas = "37.15443, -3.60759";
    }

    getMeteorologia() {
        // Obtener las coordenadas de la ciudad
        let coordenadas = this.coordenadas.split(",");
        let latitud = parseFloat(coordenadas[0]);
        let longitud = parseFloat(coordenadas[1]);

        // API Key de OpenWeatherMap
        let apiKey = "391d65997389b327fe1ad44b811d4ee9";

        // Realizar la petición AJAX
        $.ajax({
            url: "https://api.openweathermap.org/data/2.5/weather",
            data: {
                lat: latitud,
                lon: longitud,
                appid: apiKey,
                mode: "xml",
                units: "metric",
                lang: "es"
            },
            type: "GET",
            dataType: "xml"
        })
        .done(function(xml) {
            this.procesarXML(xml);
        }.bind(this))
        .fail(function(xhr, status, error) {
            console.error(
                "Error al obtener los datos meteorológicos:",
                error
            );
        });
    }

    procesarXML(xml) {
        // Extraer la información meteorológica del XML
        let temperatura = $(xml).find("temperature").attr("value");
        let sensacion = $(xml).find("feels_like").attr("value");
        let humedad = $(xml).find("humidity").attr("value");
        let presion = $(xml).find("pressure").attr("value");

        let velocidadViento = $(xml)
            .find("wind")
            .find("speed")
            .attr("value");

        let direccionViento = $(xml)
            .find("wind")
            .find("direction")
            .attr("value");

        let codigoViento = $(xml)
            .find("wind")
            .find("direction")
            .attr("code");

        let amanecer = $(xml)
            .find("city")
            .find("sun")
            .attr("rise");

        let atardecer = $(xml)
            .find("city")
            .find("sun")
            .attr("set");

        let icono = $(xml).find("weather").attr("icon");
        let descripcion = $(xml).find("weather").attr("value");

        // Obtener la fecha actual
        let fecha = new Date();

        let dia = String(fecha.getDate()).padStart(2, "0");
        let mes = String(fecha.getMonth() + 1).padStart(2, "0");
        let anio = fecha.getFullYear();

        let fechaTexto = dia + "/" + mes + "/" + anio;

        let horaAmanecer = new Date(amanecer + "Z").toLocaleTimeString(
            "es-ES", {hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid"}
        );

        let horaAtardecer = new Date(atardecer + "Z").toLocaleTimeString(
            "es-ES", {hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid"}
        );

        // Crear la sección meteorológica
        let seccion = $("<section>");

        // Crear el encabezado
        let encabezado = $("<h3>").text(
            "El tiempo meteorológico hoy (" + fechaTexto + ")"
        );

        // Crear el icono meteorológico
        let imagen = $("<img>")
            .attr(
                "src",
                "https://openweathermap.org/img/wn/" +
                icono + "@2x.png"
            )
            .attr("alt", "Tiempo actual: " + descripcion);

        // Crear la lista de información meteorológica
        let lista = $("<ul>");

        lista.append(
            $("<li>").text(
                "Temperatura actual: " + temperatura + " °C"
            )
        );

        lista.append(
            $("<li>").text(
                "Sensación térmica: " + sensacion + " °C"
            )
        );

        lista.append(
            $("<li>").text(
                "Humedad: " + humedad + " %"
            )
        );

        lista.append(
            $("<li>").text(
                "Presión atmosférica: " + presion + " hPa"
            )
        );

        lista.append(
            $("<li>").text(
                "Velocidad del viento: " + velocidadViento + " m/s"
            )
        );

        lista.append(
            $("<li>").text(
                "Dirección del viento: " +
                direccionViento + "° (" + codigoViento + ")"
            )
        );

        lista.append(
            $("<li>").text(
                "Hora de salida del sol: " + horaAmanecer
            )
        );

        lista.append(
            $("<li>").text(
                "Hora de puesta del sol: " + horaAtardecer
            )
        );

        // Añadir los elementos a la sección
        seccion.append(encabezado);
        seccion.append(imagen);
        seccion.append(lista);

        // Añadir la sección al documento
        $("main").append(seccion);
    }

    getCiudad() {
        return this.nombre;
    }

    getPais() {
        return this.pais;
    }

    getInformacionSecundaria() {
        return "<ul>" +
            "<li>Gentilicio: " + this.gentilicio + "</li>" +
            "<li>Población: " + this.poblacion + " habitantes</li>" +
            "</ul>";
    }

    escribeCoordenadas(seccion) {
        let parrafo = document.createElement("p");
        parrafo.textContent = "Coordenadas del centro de la ciudad: " +
            this.coordenadas;
        seccion.appendChild(parrafo);
    }
}


// Crear el objeto Ciudad
let granada = new Ciudad("Granada", "España", "granadino/a");

granada.rellenarAtributos();

// Crear una nueva sección
let seccionCiudad = document.createElement("section");

// Crear el encabezado
let encabezadoCiudad = document.createElement("h3");
encabezadoCiudad.textContent =
    granada.getCiudad() + " (" + granada.getPais() + ")";

seccionCiudad.appendChild(encabezadoCiudad);

// Añadir información secundaria
seccionCiudad.insertAdjacentHTML(
    "beforeend",
    granada.getInformacionSecundaria()
);

// Buscar el encabezado Meteorología
let encabezados = document.querySelectorAll("h2");
let encabezadoMeteorologia = null;

for (let encabezado of encabezados) {
    if (encabezado.textContent.trim().toLowerCase() === "meteorología") {
        encabezadoMeteorologia = encabezado;
        break;
    }
}

// Insertar la sección después del encabezado
if (encabezadoMeteorologia) {
    encabezadoMeteorologia.insertAdjacentElement(
        "afterend",
        seccionCiudad
    );

    // Escribir las coordenadas
    granada.escribeCoordenadas(seccionCiudad);
}

// Obtener la información meteorológica
granada.getMeteorologia();