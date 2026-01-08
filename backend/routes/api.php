<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
// PENTING: Panggil Controller yang tadi kita buat
use App\Http\Controllers\AnnouncementController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
*/

// Ini adalah "Jalan Tol" agar Frontend bisa mengakses data
// Alamatnya nanti jadi: http://localhost:8000/api/announcements

Route::get('/announcements', [AnnouncementController::class, 'index']);   // Untuk melihat daftar
Route::get('/announcements/{id}', [AnnouncementController::class, 'show']); // Untuk melihat satu pengumuman
Route::put('/announcements/{id}', [AnnouncementController::class, 'update']); // Untuk mengedit pengumuman (admin)
Route::post('/announcements', [AnnouncementController::class, 'store']);  // Untuk menambah baru (nanti)
Route::delete('/announcements/{id}', [AnnouncementController::class, 'destroy']); // Hapus pengumuman
// Admin login (returns ADMIN_TOKEN when credentials match .env)
use App\Http\Controllers\AdminController;

Route::post('/admin/login', [AdminController::class, 'login']);
Route::post('/admin/logout', [AdminController::class, 'logout']);
Route::get('/admin/me', [AdminController::class, 'me']);
Route::get('/admin/stats', [AnnouncementController::class, 'stats']);


Route::post('/announcements/{id}/view', [AnnouncementController::class, 'incrementView']);
Route::post('/announcements/{id}/share', [AnnouncementController::class, 'incrementShare']);
Route::post('/announcements/{id}/comments', [AnnouncementController::class, 'storeComment']);
Route::delete('/comments/{id}', [AnnouncementController::class, 'deleteComment']);


// Route bawaan (biarkan saja)
Route::middleware('auth:sanctum')->get('/user', function (Request $request) {
    return $request->user();
});