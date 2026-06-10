<?php

use Illuminate\Support\Facades\Schedule;
use App\Jobs\GenerateAiAlertsJob;

// Schedule the AI analytics alert generation daily at midnight
Schedule::job(new GenerateAiAlertsJob)->daily();
