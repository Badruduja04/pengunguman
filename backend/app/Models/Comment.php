<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Comment extends Model
{
    protected $fillable = ['announcement_id', 'author', 'content'];

    public function announcement()
    {
        return $this->belongsTo(Announcement::class);
    }
}
