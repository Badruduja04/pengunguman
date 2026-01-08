<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Announcement extends Model
{
    use HasFactory;

    // Ini adalah "Daftar Tamu VIP"
    // Hanya kolom-kolom ini yang boleh diisi datanya secara langsung
    protected $fillable = [
        'title', 
        'content', 
        'author', 
        'publish_date',
        'image',
        'category',
        'views',
        'shares'
    ];

    public function comments()
    {
        return $this->hasMany(Comment::class);
    }
}