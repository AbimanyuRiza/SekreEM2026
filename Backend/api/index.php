<?php

// Safe CORS allowlist for Vercel serverless entrypoint (Bearer token auth)
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$envOrigins = array_values(array_filter(array_map(
    'trim',
    explode(',', (string) (getenv('CORS_ALLOWED_ORIGINS') ?: 'http://localhost:8080,http://127.0.0.1:8080,http://localhost:5173'))
)));

$isAllowedOrigin = $origin !== '' && (
    in_array($origin, $envOrigins, true) ||
    preg_match('#^https://[a-zA-Z0-9-]+\.vercel\.app$#', $origin) === 1 ||
    preg_match('#^http://(localhost|127\.0\.0\.1)(:\d+)?$#', $origin) === 1
);

if ($isAllowedOrigin) {
    header("Access-Control-Allow-Origin: $origin");
    header('Vary: Origin');
}
header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, Accept, X-Requested-With');
header('Access-Control-Max-Age: 3600');

// Handle CORS preflight
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit();
}

// Force JSON response for API routes
$_SERVER['HTTP_ACCEPT'] = 'application/json';

// Preserve /api prefix on Vercel PHP runtime
$_SERVER['SCRIPT_NAME'] = '/index.php';

// Prepare writable /tmp storage directories before Laravel boots
$storagePath = '/tmp/storage';
if (! is_dir($storagePath)) {
    mkdir($storagePath, 0777, true);
    mkdir("$storagePath/framework/views", 0777, true);
    mkdir("$storagePath/framework/sessions", 0777, true);
    mkdir("$storagePath/framework/cache", 0777, true);
}

$_SERVER['APP_SERVICES_CACHE'] = '/tmp/storage/framework/cache/services.php';
$_SERVER['APP_PACKAGES_CACHE'] = '/tmp/storage/framework/cache/packages.php';
$_SERVER['APP_CONFIG_CACHE'] = '/tmp/storage/framework/cache/config.php';
$_SERVER['APP_ROUTES_CACHE'] = '/tmp/storage/framework/cache/routes.php';
$_SERVER['APP_EVENTS_CACHE'] = '/tmp/storage/framework/cache/events.php';

require __DIR__ . '/../vendor/autoload.php';

$app = require_once __DIR__ . '/../bootstrap/app.php';
$app->useStoragePath($storagePath);

$kernel = $app->make(Illuminate\Contracts\Http\Kernel::class);
$response = $kernel->handle(
    $request = Illuminate\Http\Request::capture()
);
$response->send();
$kernel->terminate($request, $response);
