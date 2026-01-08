<?php
require __DIR__ . '/../vendor/autoload.php';
$app = require_once __DIR__ . '/../bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\Admin;
use Illuminate\Support\Facades\Hash;

$updated = [];
foreach (Admin::all() as $a) {
    if (!str_starts_with($a->password, '$2y$')) {
        $plain = $a->password;
        $a->password = Hash::make($plain);
        $a->save();
        $updated[] = $a->username;
    }
}

if (count($updated) === 0) {
    echo "No non-bcrypt passwords found.\n";
} else {
    echo "Updated: " . implode(', ', $updated) . "\n";
}
