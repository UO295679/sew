<?php
/*
 * Clase GestorBaseDatos - Capa de Modelo y Persistencia (LaVuelta2026)
 * 
 * Gestiona la conexión con el servidor MySQL, la creación y mantenimiento de la
 * base de datos en Tercera Forma Normal (3FN), la importación de datos desde
 * ficheros heterogéneos (SQL, CSV, JSON y XML), la extracción web mediante scraping
 * y las consultas SQL necesarias para generar las clasificaciones oficiales de LaVuelta 2026.
 *
 * v1 - Jaime Solís Martínez 
 * v2 - B. Cristina Pelayo García-Bustelo
 */

declare(strict_types=1);
require_once 'scraper.php';

class GestorBaseDatos
{
    /* URL base que contiene las clasificaciones para usar en el scraper */
    private string $urlBaseEtapa = "https://www.lavuelta.es/es/clasificaciones/etapa-";

    /* TODO: Declaración de atributos de la clase */
    private string $server;
    private string $username;
    private string $password;
    private string $database;

    public function __construct()
    {
        /* TODO: Inicialización de los atributos de la clase */
        $this->server = 'localhost';
        $this->username = 'DBUSERSEW';
        $this->password = 'DBPSWDSEW';
        $this->database = 'lavuelta2026';
    }
    
    /* Establece una conexión con el servidor de bases de datos MySQL */
    private function conectarServidor(): mysqli
    {
        try {
            return new mysqli($this->server, $this->username, $this->password);
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con el servidor de base de datos: " . $e->getMessage());
        }
    }   

    /* Establece una conexión con la base de datos */
    private function conectarBaseDatos(): mysqli
    {
        try {
            $conexion = new mysqli($this->server, $this->username, $this->password, $this->database);
            $conexion->set_charset("utf8mb4"); /* Codificación de caracteres para nombres con tildes */
            return $conexion;
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con la base de datos '{$this->database}': " . $e->getMessage());
        }
    }

    /* Lee y valida el contenido de un archivo .sql ubicado en la carpeta scripts-SQL */
    private function leerScriptSQL(string $nombreScript): string
    {
        $ruta = __DIR__ . '/scripts-SQL/' . $nombreScript;

        if (!file_exists($ruta)) {
            throw new Exception("No se encuentra el archivo '$ruta'.");
        }

        $contenido = file_get_contents($ruta);
        if ($contenido === false) {
            throw new Exception("No se pudo leer el contenido de '$ruta'.");
        }

        return $contenido;
    }

    /* TODO: Crea la base de datos y todas sus tablas ejecutando el script SQL inicial */
    /* Requiere control de excepciones y finally */
    public function crearBaseDatos(): string
    {
        $conexion = null;

    try {
        $conexion = $this->conectarServidor();

        $script = $this->leerScriptSQL('crearBD-Lavuelta2026.sql');

        $conexion->multi_query($script);

        do {
            $resultado = $conexion->store_result();

            if ($resultado instanceof mysqli_result) {
                $resultado->free();
            }

        } while ($conexion->more_results() && $conexion->next_result());

        return 'Base de datos lavuelta2026 creada correctamente.';

    } catch (Throwable $e) {
        return 'Error al crear la base de datos: ' . $e->getMessage();

    } finally {
        if ($conexion instanceof mysqli) {
            $conexion->close();
        }
    }
    }

    /* TODO: Elimina por completo la base de datos (estructura y datos) ejecutando el script SQL de borrado */
    /* Requiere control de excepciones y finally */
    public function borrarBaseDatos(): string
    {
        $conexion = null;

    try {
        $conexion = $this->conectarServidor();

        $script = $this->leerScriptSQL('borrarBD-Lavuelta2026.sql');

        $conexion->multi_query($script);

        do {
            $resultado = $conexion->store_result();

            if ($resultado instanceof mysqli_result) {
                $resultado->free();
            }

        } while ($conexion->more_results() && $conexion->next_result());

        return 'Base de datos lavuelta2026 borrada correctamente.';

    } catch (Throwable $e) {
        return 'Error al borrar la base de datos: ' . $e->getMessage();

    } finally {
        if ($conexion instanceof mysqli) {
            $conexion->close();
        }
    }
    }
    
    /* TODO: Vacía el contenido de todas las tablas ejecutando el script SQL de reinicialización */
    /* Es necesario rereactivar las claves foráneas antes de finalizar el método */ 
    /* Requiere control de excepciones y finally */
    public function inicializarBaseDatos(): string
    {
        $conexion = null;

    try {
        $conexion = $this->conectarServidor();

        $script = $this->leerScriptSQL('reinicializarBD-Lavuelta2026.sql');

        $conexion->multi_query($script);

        do {
            $resultado = $conexion->store_result();

            if ($resultado instanceof mysqli_result) {
                $resultado->free();
            }

        } while ($conexion->more_results() && $conexion->next_result());

        return 'Base de datos reinicializada correctamente.';

    } catch (Throwable $e) {
        return 'Error al reinicializar la base de datos: '
            . $e->getMessage();

    } finally {
        if ($conexion instanceof mysqli) {
            $conexion->close();
        }
    }
    }
    
    /* TODO: Carga la información de las 21 etapas de la carrera desde el archivo en formato CSV (etapas.csv) */
    /* Requiere control de excepciones y finally */
    public function cargarCSV(): string
    {
        $conexion = null;
        $fichero = null;
        $stmt = null;
        $insertadas = 0;

        try {
            $conexion = $this->conectarBaseDatos();

            $ruta = __DIR__ . '/etapas.csv';

            if (!is_file($ruta)) {
                throw new Exception('No existe el fichero etapas.csv.');
            }

            $fichero = fopen($ruta, 'r');

            if ($fichero === false) {
                throw new Exception('No se pudo abrir etapas.csv.');
            }

            $script = $this->leerScriptSQL('insertarEtapa.sql');

            $stmt = $conexion->prepare($script);

            // Saltar la cabecera del CSV
            fgetcsv($fichero, 0, ';');

            while (($fila = fgetcsv($fichero, 0, ';')) !== false) {

                if (count($fila) < 5) {
                    continue;
                }

                $numero = (int) trim(
                    (string) $fila[0],
                    "\xEF\xBB\xBF \t\n\r\0\x0B"
                );

                $fecha = trim((string) $fila[1]);
                $salida = trim((string) $fila[2]);
                $llegada = trim((string) $fila[3]);

                $distancia = (float) str_replace(
                    ',',
                    '.',
                    preg_replace('/[^0-9,.]/', '', (string) $fila[4])
                );

                $stmt->bind_param(
                    'isssd',
                    $numero,
                    $fecha,
                    $salida,
                    $llegada,
                    $distancia
                );

                $stmt->execute();

                $insertadas++;
            }

            return "Carga CSV completada: $insertadas etapas insertadas.";

        } catch (Throwable $e) {
            return 'Error al cargar las etapas CSV: ' . $e->getMessage();

        } finally {
            if ($stmt instanceof mysqli_stmt) {
                $stmt->close();
            }

            if (is_resource($fichero)) {
                fclose($fichero);
            }

            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* Obtener un valor del JSON */
    private function valor(
        array $datos,
        array $claves,
        mixed $porDefecto = null
    ): mixed {
        foreach ($claves as $clave) {
            if (array_key_exists($clave, $datos)) {
                return $datos[$clave];
            }
        }

        return $porDefecto;
    }

    /* TODO: Carga los equipos y sus corredores desde el archivo en formato JSON (lavuelta.json) */
    /* Requiere control de excepciones y finally */
    public function cargarJSON(): string
    {
        $conexion = null;
        $stmtEquipo = null;
        $stmtCorredor = null;

        $equiposInsertados = 0;
        $corredoresInsertados = 0;

        try {
            $ruta = __DIR__ . '/../js/lavuelta.json';

            if (!is_file($ruta)) {
                throw new Exception(
                    'No se encuentra lavuelta.json en la carpeta js.'
                );
            }

            $contenido = file_get_contents($ruta);

            if ($contenido === false) {
                throw new Exception('No se pudo leer lavuelta.json.');
            }

            $datos = json_decode(
                $contenido,
                true,
                512,
                JSON_THROW_ON_ERROR
            );

            if (!is_array($datos) || !isset($datos['equipos'])) {
                throw new Exception('La estructura del JSON no es válida.');
            }

            $conexion = $this->conectarBaseDatos();

            $stmtEquipo = $conexion->prepare(
                $this->leerScriptSQL('insertarEquipo.sql')
            );

            $stmtCorredor = $conexion->prepare(
                $this->leerScriptSQL('insertarCorredor.sql')
            );

            foreach ($datos['equipos'] as $indice => $equipo) {

                // El JSON no incluye id_equipo: se asigna uno consecutivo
                $idEquipo = (int) $indice + 1;

                $codigo = (string) $equipo['codigo_uci'];
                $nombreEquipo = (string) $equipo['nombre'];

                $stmtEquipo->bind_param(
                    'iss',
                    $idEquipo,
                    $codigo,
                    $nombreEquipo
                );

                $stmtEquipo->execute();

                $equiposInsertados++;

                foreach ($equipo['corredores'] as $corredor) {

                    $dorsal = (int) $corredor['dorsal'];

                    $nombreCorredor = trim(
                        (string) $corredor['nombre'] . ' '
                        . (string) $corredor['apellidos']
                    );

                    $nacionalidad = (string) $corredor['nacionalidad_codigo'];

                    $stmtCorredor->bind_param(
                        'issi',
                        $dorsal,
                        $nombreCorredor,
                        $nacionalidad,
                        $idEquipo
                    );

                    $stmtCorredor->execute();

                    $corredoresInsertados++;
                }
            }

            return "Carga JSON completada: $equiposInsertados equipos y "
                . "$corredoresInsertados corredores insertados.";

        } catch (Throwable $e) {
            return 'Error al cargar equipos y corredores JSON: '
                . $e->getMessage();

        } finally {
            if ($stmtCorredor instanceof mysqli_stmt) {
                $stmtCorredor->close();
            }

            if ($stmtEquipo instanceof mysqli_stmt) {
                $stmtEquipo->close();
            }

            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* TODO: Carga los abandonos de la carrera desde el archivo en formato XML (abandonos.xml) */
    /* Requiere control de excepciones y finally */
    public function cargarXML(): string
    {
        $conexion = null;
        $stmt = null;
        $insertados = 0;

        try {
            $ruta = __DIR__ . '/abandonos.xml';

            if (!is_file($ruta)) {
                throw new Exception('No existe abandonos.xml.');
            }

            $contenido = file_get_contents($ruta);

            if ($contenido === false) {
                throw new Exception('No se pudo leer abandonos.xml.');
            }

            $xml = new SimpleXMLElement($contenido);

            $conexion = $this->conectarBaseDatos();

            $stmt = $conexion->prepare(
                $this->leerScriptSQL('insertarAbandono.sql')
            );

            foreach ($xml->etapa as $etapa) {

                $numeroEtapa = (int) $etapa['numero'];

                foreach ($etapa->abandono as $abandono) {

                    $dorsal = (int) $abandono['dorsal'];
                    $motivo = trim((string) $abandono);

                    $stmt->bind_param(
                        'iis',
                        $dorsal,
                        $numeroEtapa,
                        $motivo
                    );

                    $stmt->execute();

                    $insertados++;
                }
            }

            return "Carga XML completada: $insertados abandonos insertados.";

        } catch (Throwable $e) {
            return 'Error al cargar abandonos XML: ' . $e->getMessage();

        } finally {
            if ($stmt instanceof mysqli_stmt) {
                $stmt->close();
            }

            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* TODO */
    /* Llama al scraper para obtener los corredores clasificados en una etapa concreta */
    /* Para la etapa 21 los datos se leen de etapa21.csv */
    /* Requiere control de excepciones y finally en la lectura del fichero csv */
    private function descargarDatosEtapa(int $numEtapa): array
    {
        if ($numEtapa === 21) {

            $ruta = __DIR__ . '/etapa21.csv';
            $fichero = null;

            try {
                if (!is_file($ruta)) {
                    throw new Exception('No existe etapa21.csv.');
                }

                $fichero = fopen($ruta, 'r');

                if ($fichero === false) {
                    throw new Exception('No se pudo abrir etapa21.csv.');
                }

                // Saltar la cabecera
                fgetcsv($fichero, 0, ';');

                $corredores = [];

                while (($fila = fgetcsv($fichero, 0, ';')) !== false) {

                    if (count($fila) < 8) {
                        continue;
                    }

                    $corredores[] = new Corredor(
                        (string) $fila[0],
                        (string) $fila[1],
                        (string) $fila[2],
                        (string) $fila[3],
                        (string) $fila[4],
                        (string) $fila[5],
                        (string) $fila[6],
                        (string) $fila[7]
                    );
                }

                return $corredores;

            } finally {
                if (is_resource($fichero)) {
                    fclose($fichero);
                }
            }
        }

        $scraper = new ScraperVuelta(
            $this->urlBaseEtapa . $numEtapa
        );

        return $scraper->procesar();
    }
    
    /* TODO: Vacía las clasificaciones previas y carga desde la etapa 1 hasta la etapa indicada utilizando el método descargarDatosEtapa */
    /* Se debe configurar el tiempo limite con set_time_limit para evitar el limite de tiempo de PHP para operaciones largas */
    /* Requiere control de excepciones y finally */
    public function obtenerClasificacionEtapas(int $etapa): string
    {
        $conexion = null;
        $stmt = null;

        try {
            if ($etapa < 1 || $etapa > 21) {
                throw new InvalidArgumentException(
                    'El número de etapa debe estar entre 1 y 21.'
                );
            }

            set_time_limit(0);

            $conexion = $this->conectarBaseDatos();

            $script = $this->leerScriptSQL('vaciarClasificacionEtapa.sql');

            $conexion->query($script);

            $stmt = $conexion->prepare(
                $this->leerScriptSQL('insertarClasificacionEtapa.sql')
            );

            $total = 0;

            for ($numEtapa = 1; $numEtapa <= $etapa; $numEtapa++) {

                $corredores = $this->descargarDatosEtapa($numEtapa);

                foreach ($corredores as $corredor) {

                    if (
                        !$corredor instanceof Corredor
                        || (int) $corredor->dorsal <= 0
                    ) {
                        continue;
                    }

                    $dorsal = (int) $corredor->dorsal;
                    $posicion = max(1, (int) $corredor->puesto);

                    $tiempo = $this->tiempoEnSegundos(
                        $corredor->tiempo
                    );

                    $bonificacion = $this->tiempoEnSegundos(
                        $corredor->bonificacion
                    );

                    $penalizacion = $this->tiempoEnSegundos(
                        $corredor->penalizacion
                    );

                    $stmt->bind_param(
                        'iiiiii',
                        $numEtapa,
                        $dorsal,
                        $posicion,
                        $tiempo,
                        $bonificacion,
                        $penalizacion
                    );

                    $stmt->execute();

                    $total++;
                }
            }

            return "Clasificaciones cargadas correctamente hasta la etapa "
                . "$etapa ($total registros).";

        } catch (Throwable $e) {
            return 'Error al obtener las clasificaciones: '
                . $e->getMessage();

        } finally {
            if ($stmt instanceof mysqli_stmt) {
                $stmt->close();
            }

            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }
    
    /* TODO: Método que abre una única conexión, detecta cual es la última etapa y devuelve todos los datos de las clasificaciones */
    /* Requiere control de excepciones y finally */
    public function obtenerDatosClasificaciones(): array
    {
        $conexion = null;

        try {
            $conexion = $this->conectarBaseDatos();

            $resultado = $conexion->query(
                $this->leerScriptSQL('consultarUltimaEtapa.sql')
            );

            $fila = $resultado->fetch_assoc();

            $resultado->free();

            $etapa = (int) ($fila['ultima'] ?? 0);

            if ($etapa === 0) {
                return [
                    'etapaActual' => 0,
                    'infoEtapa' => '',
                    'etapa' => [],
                    'general' => [],
                    'equipos' => []
                ];
            }

            return [
                'etapaActual' => $etapa,
                'infoEtapa' => $this->obtenerInfoEtapa(
                    $conexion,
                    $etapa
                ),
                'etapa' => $this->obtenerClasificacionEtapaIndividual(
                    $conexion,
                    $etapa
                ),
                'general' => $this->obtenerClasificacionGeneral(
                    $conexion,
                    $etapa
                ),
                'equipos' => $this->obtenerClasificacionEquipos(
                    $conexion,
                    $etapa
                )
            ];

        } finally {
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* TODO: Devuelve el texto ("Salida > Llegada - dd/mm/aaaa") de una etapa concreta */
    private function obtenerInfoEtapa(mysqli $conexion, int $etapa): string
    {
        $stmt = null;

        try {
            $stmt = $conexion->prepare(
                $this->leerScriptSQL('consultarInfoEtapa.sql')
            );

            $stmt->bind_param('i', $etapa);

            $stmt->execute();

            $fila = $stmt->get_result()->fetch_assoc();

            if (!$fila) {
                return '';
            }

            $fecha = date(
                'd/m/Y',
                strtotime((string) $fila['fecha'])
            );

            return $fila['salida'] . ' > '
                . $fila['llegada'] . ' - '
                . $fecha;

        } finally {
            if ($stmt instanceof mysqli_stmt) {
                $stmt->close();
            }
        }
    }

    /* TODO: Clasificación individual de una etapa concreta */
    private function obtenerClasificacionEtapaIndividual(mysqli $conexion, int $etapa): array
    {
        $stmt = null;

        try {
            $stmt = $conexion->prepare(
                $this->leerScriptSQL('consultarClasificacionEtapa.sql')
            );

            $stmt->bind_param('i', $etapa);

            $stmt->execute();

            $resultado = $stmt->get_result();

            $lista = [];

            while ($fila = $resultado->fetch_assoc()) {

                $lista[] = [
                    'posicion' => (int) $fila['posicion'],
                    'dorsal' => (string) $fila['dorsal'],
                    'ciclista' => (string) $fila['ciclista'],
                    'nacionalidad' => (string) $fila['nacionalidad'],
                    'equipo' => (string) $fila['equipo'],
                    'tiempo' => (string) $fila['tiempo']
                ];
            }

            $resultado->free();

            return $lista;

        } finally {
            if ($stmt instanceof mysqli_stmt) {
                $stmt->close();
            }
        }
    }

    /* TODO: Clasificación general individual acumulada hasta $hastaEtapa */
    private function obtenerClasificacionGeneral(mysqli $conexion, int $hastaEtapa): array
    {
        $stmt = null;

        try {
            $stmt = $conexion->prepare(
                $this->leerScriptSQL('consultarClasificacionGeneral.sql')
            );

            $stmt->bind_param(
                'ii',
                $hastaEtapa,
                $hastaEtapa
            );

            $stmt->execute();

            $resultado = $stmt->get_result();

            $lista = [];
            $posicion = 1;

            while ($fila = $resultado->fetch_assoc()) {

                $lista[] = [
                    'posicion' => $posicion++,
                    'dorsal' => (string) $fila['dorsal'],
                    'ciclista' => (string) $fila['ciclista'],
                    'nacionalidad' => (string) $fila['nacionalidad'],
                    'equipo' => (string) $fila['equipo'],
                    'tiempo' => (string) $fila['tiempo_total']
                ];
            }

            $resultado->free();

            return $lista;

        } finally {
            if ($stmt instanceof mysqli_stmt) {
                $stmt->close();
            }
        }
    }

    /* TODO: Clasificación general por equipos hasta $hastaEtapa (suma de los 3 mejores tiempos por etapa) */
    private function obtenerClasificacionEquipos(mysqli $conexion, int $hastaEtapa): array
    {
        $stmt = null;

        try {
            $stmt = $conexion->prepare(
                $this->leerScriptSQL('consultarClasificacionEquipos.sql')
            );

            $stmt->bind_param('i', $hastaEtapa);

            $stmt->execute();

            $resultado = $stmt->get_result();

            $tiempos = [];

            while ($fila = $resultado->fetch_assoc()) {

                $id = (int) $fila['id_equipo'];
                $etapa = (int) $fila['etapa'];

                $tiempos[$id]['codigo_uci'] =
                    (string) $fila['codigo_uci'];

                $tiempos[$id]['equipo'] =
                    (string) $fila['equipo'];

                $tiempos[$id]['etapas'][$etapa][] =
                    (int) $fila['tiempo_segundos'];
            }

            $resultado->free();

            $lista = [];

            foreach ($tiempos as $equipo) {

                $total = 0;

                foreach ($equipo['etapas'] as $tiemposEtapa) {

                    sort($tiemposEtapa, SORT_NUMERIC);

                    // Se suman únicamente los tres mejores tiempos
                    $total += array_sum(
                        array_slice($tiemposEtapa, 0, 3)
                    );
                }

                $horas = intdiv($total, 3600);
                $minutos = intdiv($total % 3600, 60);
                $segundos = $total % 60;

                $lista[] = [
                    'codigo_uci' => $equipo['codigo_uci'],
                    'equipo' => $equipo['equipo'],
                    '_segundos' => $total,
                    'tiempo' => sprintf(
                        '%02d:%02d:%02d',
                        $horas,
                        $minutos,
                        $segundos
                    )
                ];
            }

            // Ordenar los equipos por tiempo total
            usort(
                $lista,
                static fn(array $a, array $b): int =>
                    $a['_segundos'] <=> $b['_segundos']
            );

            foreach ($lista as $i => &$equipo) {
                $equipo['posicion'] = $i + 1;
                unset($equipo['_segundos']);
            }

            unset($equipo);

            return $lista;

        } finally {
            if ($stmt instanceof mysqli_stmt) {
                $stmt->close();
            }
        }
    }


    /* Convierte cadenas de tiempo ("04h 58' 01''", "B : 10''") a segundos enteros */
    private function tiempoEnSegundos(string $tiempo): int
    {
        $limpio = trim(str_replace(['B :', 'P :', '+', 'h', "''", "'"], ' ', $tiempo));

        if ($limpio === '' || $limpio === '-') {
            return 0;
        }

        $partes = array_map('intval', preg_split('/\s+/', $limpio));

        if (count($partes) === 3) {
            return ($partes[0] * 3600) + ($partes[1] * 60) + $partes[2];
        }
        if (count($partes) === 2) {
            return ($partes[0] * 60) + $partes[1];
        }

        return $partes[0] ?? 0;
    }

} // Fin de la clase GestorBaseDatos
