"use strict";

class Ciclista {
    constructor(dorsal, nacionalidad, nacionalidad_codigo,
                nombre, apellidos, fecha_nacimiento) {

        this.dorsal = dorsal;
        this.nacionalidad = nacionalidad;
        this.nacionalidad_codigo = nacionalidad_codigo;
        this.nombre = nombre;
        this.apellidos = apellidos;
        this.fecha_nacimiento = fecha_nacimiento;
    }

    getNombreCompleto() {
        return this.nombre + " - " + this.apellidos;
    }

    getDorsal() {
        return this.dorsal;
    }

    getInformacionAdicional() {
        return this.fecha_nacimiento + ", " + this.nacionalidad;
    }
}

class Equipo {
    constructor(nombre, codigoUCI, pais) {
        this.nombre = nombre;
        this.codigoUCI = codigoUCI;
        this.pais = pais;
        this.director = "";
        this.categoria = "";
        this.paginaWeb = "";
        this.alineacion = [];
    }

    rellenarAtributos() {
        this.director = "Phil West";
        this.categoria = "UCI WorldTeam";
        this.paginaWeb =
            "https://www.lavuelta.es/es/equipo/TPP/team-picnic-postnl";
    }

    datosBasicos() {
        return this.nombre + " (" + this.codigoUCI + ")";
    }

    getPais() {
        return this.pais;
    }

    getInformacionSecundaria() {
        return "<ul>" +
            "<li>Director deportivo: " + this.director + "</li>" +
            "<li>Categoría: " + this.categoria + "</li>" +
            "</ul>";
    }

    getPaginaWeb(seccion) {
        let parrafo = document.createElement("p");
        let enlace = document.createElement("a");

        enlace.href = this.paginaWeb;
        enlace.textContent = "Consultar ficha oficial del equipo";
        enlace.target = "_blank";
        enlace.rel = "noopener noreferrer";

        parrafo.appendChild(enlace);
        seccion.appendChild(parrafo);
    }

    async leerEquipo() {
        try {
            const respuesta = await fetch("js/lavuelta.json");

            if (!respuesta.ok) {
                throw new Error("No se pudo leer lavuelta.json");
            }

            const datos = await respuesta.json();

            const equipo = datos.equipos.find(
                e => e.codigo_uci === this.codigoUCI
            );

            if (!equipo || !equipo.corredores.length) {
                throw new Error("No hay corredores para " + this.codigoUCI);
            }

            this.alinearCiclistas(equipo.corredores);
            this.mostrarAlineacion();

        } catch (error) {
            console.error(error);

            const aviso = document.createElement("p");
            aviso.textContent =
                "No se ha podido cargar la alineación del equipo.";

            document.querySelector("main").appendChild(aviso);
        }
    }

    alinearCiclistas(corredores) {
        this.alineacion = [];

        corredores.forEach(corredor => {
            const ciclista = new Ciclista(
                corredor.dorsal,
                corredor.nacionalidad,
                corredor.nacionalidad_codigo,
                corredor.nombre,
                corredor.apellidos,
                corredor.fecha_nacimiento
            );

            this.alineacion.push(ciclista);
        });

        // Ordenar los ciclistas por dorsal
        this.alineacion.sort((a, b) => a.getDorsal() - b.getDorsal());
    }

    mostrarAlineacion() {
        const seccion = document.createElement("section");

        const titulo = document.createElement("h3");
        titulo.textContent = "Alineación de corredores";
        seccion.appendChild(titulo);

        this.alineacion.forEach(ciclista => {
            const articulo = document.createElement("article");

            const nombre = document.createElement("h4");
            nombre.textContent = ciclista.getNombreCompleto();

            const imagen = document.createElement("img");
            imagen.src = "multimedia/ciclista-generico.png";
            imagen.alt = "Icono genérico de un ciclista";
            imagen.width = 128;
            imagen.height = 128;

            const dorsal = document.createElement("p");
            dorsal.textContent = ciclista.getDorsal();

            const informacion = document.createElement("p");
            informacion.textContent = ciclista.getInformacionAdicional();

            articulo.append(nombre, imagen, dorsal, informacion);
            seccion.appendChild(articulo);
        });

        document.querySelector("main").appendChild(seccion);
    }
}

// Creación del equipo asignado
const picnicPostNL = new Equipo(
    "Team Picnic-PostNL",
    "TPP",
    "Países Bajos"
);

picnicPostNL.rellenarAtributos();

// Información del equipo
const seccionEquipo = document.createElement("section");

const tituloEquipo = document.createElement("h3");
tituloEquipo.textContent =
    picnicPostNL.datosBasicos() + " - " + picnicPostNL.getPais();

seccionEquipo.appendChild(tituloEquipo);

seccionEquipo.insertAdjacentHTML(
    "beforeend",
    picnicPostNL.getInformacionSecundaria()
);

const encabezadoEquipo = document.querySelector("main > h2");

encabezadoEquipo.insertAdjacentElement("afterend", seccionEquipo);

picnicPostNL.getPaginaWeb(seccionEquipo);

// Lectura de la alineación desde el JSON
picnicPostNL.leerEquipo();