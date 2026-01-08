<?php

namespace App\Http\Controllers;

use App\Models\Admin;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AdminController extends Controller
{
    // Login admin: returns api_token
    public function login(Request $request)
    {
        $request->validate([
            'username' => 'required|string',
            'password' => 'required|string',
        ]);

        $username = $request->input('username');
        $password = $request->input('password');
        
        $admin = Admin::where('username', $username)->first();
        
        if (! $admin) {
            \Log::warning('Admin login failed: username not found', ['username' => $username]);
            return response()->json(['success' => false, 'message' => 'Unauthorized'], 401);
        }
        
        if (! Hash::check($password, $admin->password)) {
            \Log::warning('Admin login failed: password mismatch', ['username' => $username]);
            return response()->json(['success' => false, 'message' => 'Unauthorized'], 401);
        }

        // generate api token
        $token = Str::random(60);
        $admin->api_token = hash('sha256', $token);
        $admin->save();

        // return plain token (store hashed in DB)
        return response()->json(['success' => true, 'token' => $token]);
    }

    // Logout admin (invalidate token)
    public function logout(Request $request)
    {
        $token = $request->header('X-Admin-Token') ?: $request->bearerToken();
        if (! $token) {
            return response()->json(['success' => false, 'message' => 'Unauthorized'], 401);
        }

        $hash = hash('sha256', $token);
        $admin = Admin::where('api_token', $hash)->first();
        if (! $admin) {
            return response()->json(['success' => false, 'message' => 'Unauthorized'], 401);
        }

        $admin->api_token = null;
        $admin->save();

        return response()->json(['success' => true, 'message' => 'Logged out']);
    }

    // Return current admin info if token valid
    public function me(Request $request)
    {
        \Log::info('AdminController::me called');
        $token = $request->header('X-Admin-Token') ?: $request->bearerToken();
        \Log::info('Token received: ' . ($token ? 'yes' : 'no') . ' Length: ' . strlen($token));

        if (! $token) {
            \Log::warning('No token provided');
            return response()->json(['success' => false, 'message' => 'Unauthorized'], 401);
        }
        $hash = hash('sha256', $token);
        $admin = Admin::where('api_token', $hash)->first();
        
        if (! $admin) {
             \Log::warning('Token invalid (hash lookup failed)');
            return response()->json(['success' => false, 'message' => 'Unauthorized'], 401);
        }

        \Log::info('Admin found: ' . $admin->username);
        return response()->json(['success' => true, 'data' => [
            'username' => $admin->username,
            'name' => $admin->name ?? $admin->username
        ]]);
    }
}
