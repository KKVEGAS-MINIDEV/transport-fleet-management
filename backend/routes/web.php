<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json([
        'message' => 'Fleet Management API is running.',
        'version' => '1.0.0',
        'status' => 'healthy'
    ]);
});
