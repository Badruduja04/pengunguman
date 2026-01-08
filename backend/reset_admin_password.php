<?php

require __DIR__ . '/vendor/autoload.php';
$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\Admin;
use Illuminate\Support\Facades\Hash;

// Reset password admin ke 'password'
$admin = Admin::where('username', 'admin')->first();

if ($admin) {
    $admin->password = Hash::make('password');
    $admin->save();
    echo "Password admin berhasil di-reset ke: password\n";
    echo "Username: admin\n";
    echo "Password: password\n";
} else {
    echo "Admin tidak ditemukan. Membuat admin baru...\n";
    Admin::create([
        'username' => 'admin',
        'password' => Hash::make('password'),
        'name' => 'Administrator'
    ]);
    echo "Admin berhasil dibuat!\n";
    echo "Username: admin\n";
    echo "Password: password\n";
}

