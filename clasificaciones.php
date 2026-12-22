<?php
declare(strict_types=1);

require_once __DIR__ . '/php/controladorClasificaciones.php';

$controlador = new ControladorClasificaciones();

$contenidoMain = $controlador->obtenerContenidoMain();
?>
<!DOCTYPE HTML>

<html lang="es">
<head>
    <!-- Datos que describen el documento -->
    <meta charset="UTF-8" />
    <title>LaVuelta2026: Clasificaciones</title>

    <meta name="author" content="Darío Corbeira Presno" />
    <meta name="description" content="Documento clasificaciones.php del proyecto LaVuelta2026" />

    <meta name ="viewport" content ="width=device-width, initial-scale=1.0" />
    <link rel="icon" href="multimedia/favicon.ico" type="image/x-icon" />
    <script src="js/menu.js" defer></script>
    <script src="js/buscador.js" defer></script>
    <!--Enlace a las hojas de estilo-->
    <link rel="stylesheet" type="text/css" href="estilo/estilo.css" />
    <link rel="stylesheet" type="text/css" href="estilo/layout.css" />
</head>

<body>
   <header>
        <h1><a href="index.html">LaVuelta2026</a></h1>
        <button type="button"
            aria-label="Abrir menú de navegación"
            aria-expanded="false">☰</button>
        <nav>
            <a href="index.html" title="Página principal de LaVuelta2026">Inicio</a>
            <a href="ciclista.html" title="Información sobre el ciclista Timo Roosen">Ciclista</a>
            <a href="equipo.html" title="Información sobre el equipo Team Picnic PostNL">Equipo</a>
            <a href="etapa.html" title="Información detallada de la etapa">Etapa</a>
            <a href="meteorologia.html" title="Predicción meteorológica de la etapa">Meteorología</a>
            <a href="clasificaciones.php" title="Clasificaciones de la carrera" aria-current="page">Clasificaciones</a>
            <a href="juegos.html" title="Juego de preguntas sobre la etapa">Juegos</a>
            <a href="ayuda.html" title="Ayuda y navegación del sitio web">Ayuda</a>
        </nav>
    </header>
    <!-- Herramientas -->
    <div>
    <search aria-label="Buscador">
        <label for="busqueda">
        <img src="multimedia/buscador.png"
             alt="icono lupa" />
        </label>

        <input type="search"
           id="busqueda"
           aria-label="Buscar"
           placeholder="Buscar..." />
    </search>
    <a href="php/admin.php" title="Acceder a la administración">
        <img src="multimedia/admin.png"
             alt="icono admin"
             width="16"
             height="16" />
        Admin
    </a>
    </div>
    <nav aria-label="migas">
        <ol>
            <li><a href="index.html">Inicio</a></li>
            <li>| Clasificaciones</li>
        </ol>
    </nav>
    <main>
        <?= $contenidoMain ?>
    </main>
    <footer>
        <p>Darío Corbeira Presno</p>
        <address>
            <a href="mailto:UO295679@uniovi.es">
                UO295679@uniovi.es
            </a>
        </address>
    </footer>
</body>
</html>