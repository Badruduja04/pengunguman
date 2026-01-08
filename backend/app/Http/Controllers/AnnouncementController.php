<?php

namespace App\Http\Controllers;

use App\Models\Announcement; // Panggil Model
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use App\Models\Admin;

class AnnouncementController extends Controller
{
    // 1. Fungsi untuk melihat semua pengumuman (GET)
    // 1. Fungsi untuk melihat semua pengumuman (GET)
    public function index(Request $request)
    {
        $query = Announcement::withCount('comments')->latest();

        // Optional filtering by category
        if ($request->has('category') && $request->category !== 'All') {
            $query->where('category', $request->category);
        }

        // Ambil semua data
        $announcements = $query->get();
        
        return response()->json([
            'success' => true,
            'message' => 'Daftar Pengumuman',
            'data'    => $announcements
        ], 200);
    }

    // Show single announcement
    public function show($id)
    {
        $announcement = Announcement::with('comments')->find($id);
        if (! $announcement) {
            return response()->json(['success' => false, 'message' => 'Pengumuman tidak ditemukan'], 404);
        }
        return response()->json(['success' => true, 'data' => $announcement], 200);
    }

    // 2. Fungsi untuk membuat pengumuman baru (POST)
    public function store(Request $request)
    {
        // Simple admin token check (validate against admins table: token is returned plain and stored hashed)
        $token = $request->header('X-Admin-Token') ?: $request->bearerToken();
        if (! $token) {
            return response()->json(['success' => false, 'message' => 'Unauthorized'], 401);
        }
        $hash = hash('sha256', $token);
        $admin = Admin::where('api_token', $hash)->first();
        if (! $admin) {
            return response()->json(['success' => false, 'message' => 'Unauthorized'], 401);
        }

        // Validasi input dulu biar tidak asal-asalan
        $request->validate([
            'title'   => 'required',
            'content' => 'required',
            'author'  => 'required',
            'publish_date' => 'required|date',
            'category' => 'required|in:Umum,Akademik,Event',
        ]);

        // Simpan ke database
        $data = [
            'title'   => $request->title,
            'content' => $request->content,
            'author'  => $request->author,
            'publish_date' => $request->publish_date,
            'category' => $request->category,
        ];

        // Handle optional image upload
        if ($request->hasFile('image') && $request->file('image')->isValid()) {
            $file = $request->file('image');
            $filename = time() . '_' . preg_replace('/[^A-Za-z0-9\-_\.]/', '_', $file->getClientOriginalName());
            // store on the public disk so files go to storage/app/public/announcements
            // which is the directory mounted to the assets container.
            $file->storeAs('announcements', $filename, 'public');
            // front-end will access via assets container at /storage/announcements/filename
            $data['image'] = '/storage/announcements/' . $filename;
        }

        $announcement = Announcement::create($data);

        return response()->json([
            'success' => true,
            'message' => 'Pengumuman Berhasil Dibuat!',
            'data'    => $announcement
        ], 201);
    }

    // Hapus pengumuman
    public function destroy($id)
    {
        // Simple admin token check (validate against admins table)
        $token = request()->header('X-Admin-Token') ?: request()->bearerToken();
        if (! $token) {
            return response()->json(['success' => false, 'message' => 'Unauthorized'], 401);
        }
        $hash = hash('sha256', $token);
        $admin = Admin::where('api_token', $hash)->first();
        if (! $admin) {
            return response()->json(['success' => false, 'message' => 'Unauthorized'], 401);
        }

        $announcement = Announcement::find($id);
        if (! $announcement) {
            return response()->json(['success' => false, 'message' => 'Pengumuman tidak ditemukan'], 404);
        }

        // Hapus file gambar jika ada
        if ($announcement->image) {
            // image stored as '/storage/announcements/filename'
            $path = ltrim($announcement->image, '/'); // storage/announcements/filename
            // map to storage/app/public
            if (strpos($path, 'storage/') === 0) {
                $storagePath = substr($path, strlen('storage/'));
                if (Storage::disk('public')->exists($storagePath)) {
                    Storage::disk('public')->delete($storagePath);
                }
            }
        }

        $announcement->delete();

        return response()->json(['success' => true, 'message' => 'Pengumuman dihapus']);
    }

    // Update pengumuman (admin)
    public function update(Request $request, $id)
    {
        // Simple admin token check
        $token = $request->header('X-Admin-Token') ?: $request->bearerToken();
        if (! $token) {
            return response()->json(['success' => false, 'message' => 'Unauthorized'], 401);
        }
        $hash = hash('sha256', $token);
        $admin = Admin::where('api_token', $hash)->first();
        if (! $admin) {
            return response()->json(['success' => false, 'message' => 'Unauthorized'], 401);
        }

        $announcement = Announcement::find($id);
        if (! $announcement) {
            return response()->json(['success' => false, 'message' => 'Pengumuman tidak ditemukan'], 404);
        }

        // Validate input
        $request->validate([
            'title'   => 'required',
            'content' => 'required',
            'author'  => 'required',
            'publish_date' => 'required|date',
            'category' => 'required|in:Umum,Akademik,Event',
        ]);

        $announcement->title = $request->title;
        $announcement->content = $request->content;
        $announcement->author = $request->author;
        $announcement->publish_date = $request->publish_date;
        $announcement->category = $request->category;

        // Handle optional new image upload: store new and delete old
        if ($request->hasFile('image') && $request->file('image')->isValid()) {
            // delete old image if exists
            if ($announcement->image) {
                $path = ltrim($announcement->image, '/'); // storage/announcements/filename
                if (strpos($path, 'storage/') === 0) {
                    $storagePath = substr($path, strlen('storage/'));
                    if (Storage::disk('public')->exists($storagePath)) {
                        Storage::disk('public')->delete($storagePath);
                    }
                }
            }

            $file = $request->file('image');
            $filename = time() . '_' . preg_replace('/[^A-Za-z0-9\-_\.]/', '_', $file->getClientOriginalName());
            $file->storeAs('announcements', $filename, 'public');
            $announcement->image = '/storage/announcements/' . $filename;
        }

        $announcement->save();

        return response()->json(['success' => true, 'message' => 'Pengumuman diperbarui', 'data' => $announcement], 200);
    }

    // Increment Views
    public function incrementView($id)
    {
        $announcement = Announcement::find($id);
        if ($announcement) {
            $announcement->increment('views');
            return response()->json(['success' => true]);
        }
        return response()->json(['success' => false, 'message' => 'Not found'], 404);
    }

    // Increment Shares
    public function incrementShare($id)
    {
        $announcement = Announcement::find($id);
        if ($announcement) {
            $announcement->increment('shares');
            return response()->json(['success' => true]);
        }
        return response()->json(['success' => false, 'message' => 'Not found'], 404);
    }

    // Store Comment
    public function storeComment(Request $request, $id)
    {
        $request->validate([
            'author' => 'required',
            'content' => 'required'
        ]);

        $announcement = Announcement::find($id);
        if (!$announcement) {
            return response()->json(['success' => false, 'message' => 'Not found'], 404);
        }

        $comment = $announcement->comments()->create([
            'author' => $request->author,
            'content' => $request->content
        ]);

        return response()->json(['success' => true, 'data' => $comment], 201);
    }

    // Admin Stats
    public function stats()
    {
        // Simple security check (or middleware)
        $token = request()->header('X-Admin-Token') ?: request()->bearerToken();
        if (!$token) return response()->json(['success' => false], 401);
        
        $totalPosts = Announcement::count();
        $totalViews = Announcement::sum('views');
        $popular = Announcement::orderByDesc('views')->take(5)->get();

        return response()->json([
            'success' => true,
            'total_posts' => $totalPosts,
            'total_views' => (int)$totalViews,
            'popular_posts' => $popular
        ]);
    }

    // Delete Comment (Admin only)
    public function deleteComment($id)
    {
        // Simple admin token check
        $token = request()->header('X-Admin-Token') ?: request()->bearerToken();
        if (!$token) {
            return response()->json(['success' => false, 'message' => 'Unauthorized'], 401);
        }
        $hash = hash('sha256', $token);
        $admin = Admin::where('api_token', $hash)->first();
        if (!$admin) {
            return response()->json(['success' => false, 'message' => 'Unauthorized'], 401);
        }

        $comment = \App\Models\Comment::find($id);
        if (!$comment) {
            return response()->json(['success' => false, 'message' => 'Comment not found'], 404);
        }

        $comment->delete();

        return response()->json(['success' => true, 'message' => 'Comment deleted']);
    }
}