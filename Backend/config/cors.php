<?php

return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],
    'allowed_methods' => ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    'allowed_origins' => array_values(array_filter(array_map(
        'trim',
        explode(',', (string) env(
            'CORS_ALLOWED_ORIGINS',
            'https://sekreem.zaza.my.id,http://localhost:8080,http://127.0.0.1:8080,http://localhost:5173'
        ))
    ))),
    'allowed_origins_patterns' => [
        '#^https://[a-zA-Z0-9-]+\.zaza\.my\.id$#',
        '#^https://[a-zA-Z0-9-]+\.vercel\.app$#',
        '#^http://(localhost|127\.0\.0\.1)(:\d+)?$#',
    ],
    'allowed_headers' => ['Content-Type', 'Authorization', 'Accept', 'X-Requested-With'],
    'exposed_headers' => [],
    'max_age' => 3600,
    'supports_credentials' => false,
];
