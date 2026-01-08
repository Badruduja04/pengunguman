<?php

require __DIR__ . '/vendor/autoload.php';
$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\Admin;
use Illuminate\Support\Facades\Hash;

$admin = Admin::where('username', 'admin')->first();

if ($admin) {
    echo "Admin ditemukan!\n";
    echo "Username: " . $admin->username . "\n";
    echo "Password hash preview: " . substr($admin->password, 0, 30) . "...\n\n";
    
    // Test beberapa password
    $testPasswords = ['password', 'admin', 'Password', 'PASSWORD'];
    
    echo "Testing passwords:\n";
    foreach ($testPasswords as $pwd) {
        $match = Hash::check($pwd, $admin->password);
        echo "- '$pwd': " . ($match ? "✓ MATCH" : "✗ NO MATCH") . "\n";
    }
} else {
    echo "Admin tidak ditemukan!\n";
}

