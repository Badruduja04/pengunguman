<?php

require __DIR__ . '/vendor/autoload.php';
$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\Admin;
use Illuminate\Support\Facades\Hash;

echo "=== DAFTAR ADMIN ===\n\n";

$admins = Admin::all();

if ($admins->isEmpty()) {
    echo "Tidak ada admin di database.\n";
} else {
    foreach ($admins as $admin) {
        echo "Username: {$admin->username}\n";
        echo "Name: {$admin->name}\n";
        echo "Password hash: " . substr($admin->password, 0, 30) . "...\n";
        
        // Test password umum
        $testPasswords = ['password', 'admin', 'badru', 'Password', 'PASSWORD'];
        $matched = [];
        foreach ($testPasswords as $pwd) {
            if (Hash::check($pwd, $admin->password)) {
                $matched[] = $pwd;
            }
        }
        
        if (!empty($matched)) {
            echo "Password yang cocok: " . implode(', ', $matched) . "\n";
        } else {
            echo "Tidak ada password umum yang cocok\n";
        }
        echo "---\n";
    }
}

echo "\n=== INFORMASI LOGIN ===\n";
echo "Untuk login, gunakan:\n";
echo "Username: admin\n";
echo "Password: password\n";

