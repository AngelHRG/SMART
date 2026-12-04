<?php
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode(["ok" => false, "error" => "Método no permitido. Usa POST."]);
    exit;
}

$raw = file_get_contents("php://input");
$data = json_decode($raw, true);

$folio = trim($data["folio"] ?? "");
$categoria = trim($data["categoria"] ?? "");
$departamento = trim($data["departamento"] ?? "");
$ubicacion = trim($data["ubicacion"] ?? "");
$descripcion = trim($data["descripcion"] ?? "");
$fecha = trim($data["fecha"] ?? "");

if ($folio === "" || $categoria === "" || $ubicacion === "" || $descripcion === "" || $fecha === "") {
    http_response_code(400);
    echo json_encode(["ok" => false, "error" => "Faltan campos obligatorios."]);
    exit;
}

$host = "127.0.0.1";
$db = "smart_parras";
$user = "root";
$pass = ""; 

try {
    $pdo = new PDO(
        "mysql:host={$host};dbname={$db};charset=utf8mb4",
        $user,
        $pass,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
        ]
    );

    $sql = "INSERT INTO denuncias (folio, categoria, departamento, ubicacion, descripcion, fecha_incidente)
            VALUES (:folio, :categoria, :departamento, :ubicacion, :descripcion, :fecha)";
    $stmt = $pdo->prepare($sql);
    $stmt->execute([
        ":folio" => $folio,
        ":categoria" => $categoria,
        ":departamento" => $departamento,
        ":ubicacion" => $ubicacion,
        ":descripcion" => $descripcion,
        ":fecha" => $fecha
    ]);

    echo json_encode(["ok" => true, "folio" => $folio]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["ok" => false, "error" => "Error al guardar en base de datos: " . $e->getMessage()]);
}