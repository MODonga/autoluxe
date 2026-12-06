<?php

use App\Http\Middleware\SecurityHeaders;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->append(SecurityHeaders::class);
        // API only, there is no login page to redirect to. Laravel's default is
        // route('login'), which does not exist here, so an unauthenticated call would
        // end as a 500 instead of a 401.
        $middleware->redirectGuestsTo(fn () => null);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Expected domain failures are not errors: keep them out of the error log.
        $exceptions->dontReport(\App\Exceptions\BusinessRuleException::class);
        $exceptions->dontReport(\App\Services\PaymentDeclined::class);
        $exceptions->shouldRenderJsonWhen(fn (Request $request) => true);

        // This is an API only: an unauthenticated call answers 401 JSON even when the client
        // sends no Accept header. Without this Laravel tries to redirect to a named "login"
        // route, which does not exist here, and the request ends as a 500.
        $exceptions->render(function (AuthenticationException $e, Request $request) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        });
    })->create();
