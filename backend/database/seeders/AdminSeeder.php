<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use App\Models\Admin;

class AdminSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $username = env('ADMIN_USER', 'admin');
        $password = env('ADMIN_PASS', 'password');
        $name = env('ADMIN_NAME', 'Administrator');

        // Create or update default admin
        Admin::updateOrCreate(
            ['username' => $username],
            ['password' => Hash::make($password), 'name' => $name]
        );
    }
}
