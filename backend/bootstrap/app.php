<?php

use App\Http\Middleware\SecurityHeaders;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->append(SecurityHeaders::class);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Expected domain failures are not errors: keep them out of the error log.
        $exceptions->dontReport(\App\Exceptions\BusinessRuleException::class);
        $exceptions->dontReport(\App\Services\PaymentDeclined::class);
        $exceptions->shouldRenderJsonWhen(fn (Request $request) => true);
    })->create();
