class Carrusel {

    constructor(busqueda) {
        this.busqueda = busqueda;
        this.actual = 0;
        this.maximo = 4;
        this.fotografias = [];
        this.imagen = null;
    }

    // Obtener las fotografías de Flickr
    getFotografias() {

        // Reservar el sitio del carrusel en el documento
        this.articulo = $("<article></article>");

        let encabezado = $("<h2></h2>");
        encabezado.text("Instantáneas de LaVuelta");

        this.articulo.append(encabezado);

        $("main").append(this.articulo);

        let flickrAPI = "https://api.flickr.com/services/feeds/photos_public.gne?jsoncallback=?";

        $.getJSON(flickrAPI, {
            tags: this.busqueda,
            tagmode: "any",
            format: "json"
        })
        .done(function(datos) {
            this.procesarJSONFotografias(datos);
        }.bind(this))
        .fail(function() {
            console.error("Error al obtener las fotografías de Flickr.");
        });
    }

    // Procesar la información del objeto JSON
    procesarJSONFotografias(datos) {

        this.fotografias = [];

        $.each(datos.items, function(indice, item) {

            if (item.media && item.media.m) {

                let fotografia = item.media.m.replace(
                    /_m(\.[a-zA-Z0-9]+)$/,
                    "_z$1"
                );

                // Guardar fotografías diferentes
                if (!this.fotografias.includes(fotografia)) {
                    this.fotografias.push(fotografia);
                }
            }

            // Obtener únicamente cinco fotografías
            if (this.fotografias.length === this.maximo + 1) {
                return false;
            }

        }.bind(this));

        if (this.fotografias.length === this.maximo + 1) {
            this.mostrarFotografias();
        } else {
            console.error("Flickr no ha devuelto cinco fotografías.");
        }
    }

    // Mostrar la primera fotografía del carrusel
    mostrarFotografias() {

        this.imagen = $("<img />");
        this.imagen.attr("src", this.fotografias[this.actual]);
        this.imagen.attr("alt", "Fotografía de La Vuelta");

        this.articulo.append(this.imagen);

        // Cambiar la fotografía cada tres segundos
        setInterval(this.cambiarFotografia.bind(this), 3000);
    }

    // Cambiar la fotografía mostrada
    cambiarFotografia() {

        if (this.actual < this.maximo) {
            this.actual++;
        } else {
            this.actual = 0;
        }

        this.imagen.attr("src", this.fotografias[this.actual]);
    }
}

// Crear el carrusel y obtener las fotografías
let carrusel = new Carrusel("lavuelta2026");

carrusel.getFotografias();