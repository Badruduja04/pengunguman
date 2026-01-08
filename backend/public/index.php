<?php

use Illuminate\Foundation\Application;
use Illuminate\Http\Request;

define('LARAVEL_START', microtime(true));

// Determine if the application is in maintenance mode...
if (file_exists($maintenance = __DIR__.'/../storage/framework/maintenance.php')) {
    require $maintenance;
}

// Register the Composer autoloader...
require __DIR__.'/../vendor/autoload.php';

// Bootstrap Laravel and handle the request...
/** @var Application $app */
$app = require_once __DIR__.'/../bootstrap/app.php';

// Simple CORS handling for local dev: respond to OPTIONS early and add headers only
// when they are not already provided by the framework to avoid duplicate values.
// Allow all origins during local development; adjust in production as needed.
$origin = $_SERVER['HTTP_ORIGIN'] ?? '*';

// For OPTIONS preflight we short-circuit and send the CORS headers here
// (then exit) so the framework does not produce another response.
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Origin, X-Requested-With, Content-Type, Accept, Authorization, X-Admin-Token');
    header('Access-Control-Allow-Credentials: true');
    http_response_code(204);
    exit;
}

$response = $app->handleRequest(Request::capture());
// Ensure CORS headers are present on the response object as well, but avoid
// overwriting if the framework already set them (prevent duplicate values).
// Guard that $response is an object so method_exists() is not called with null.
if (is_object($response) && method_exists($response, 'headers')) {
    try {
        if (! $response->headers->has('Access-Control-Allow-Origin')) {
            $response->headers->set('Access-Control-Allow-Origin', $origin);
        }
        if (! $response->headers->has('Access-Control-Allow-Methods')) {
            $response->headers->set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
        }
        if (! $response->headers->has('Access-Control-Allow-Headers')) {
            $response->headers->set('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization, X-Admin-Token');
        }
        if (! $response->headers->has('Access-Control-Allow-Credentials')) {
            $response->headers->set('Access-Control-Allow-Credentials', 'true');
        }
    } catch (Throwable $e) {
        // ignore if headers can't be set
    }
}

// If the framework returned a Response object and it has send(), call it; otherwise rely on default behavior
if (is_object($response) && method_exists($response, 'send')) {
    $response->send();
}
