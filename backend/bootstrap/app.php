<?php

use App\Http\Middleware\EnsureRequestSize;
use App\Http\Middleware\SecurityHeaders;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->append(SecurityHeaders::class);
        $middleware->append(EnsureRequestSize::class);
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

        // One clean shape for every HTTP error (404, 405, 419, 429, ...). Laravel's default JSON
        // body for these carries the exception class, the file and a trace whenever APP_DEBUG is on,
        // which hands an attacker the framework version and the absolute paths on the server.
        $exceptions->render(function (HttpExceptionInterface $e, Request $request) {
            $status = $e->getStatusCode();
            $message = match (true) {
                $status === 404 => 'Not found.',
                $status === 405 => 'Method not allowed.',
                $status === 419 => 'Page expired.',
                $status === 429 => 'Too many requests.',
                $status >= 500 => 'Server error.',
                default => 'Request rejected.',
            };

            return response()->json(
                ['message' => $message, 'code' => 'http_'.$status],
                $status,
                $e->getHeaders(),
            );
        });

        // Anything unexpected answers a generic 500. The detail goes to the log, never to the client,
        // even on a host that was left with APP_DEBUG=true.
        $exceptions->render(function (Throwable $e, Request $request) {
            $handled = $e instanceof ValidationException
                || $e instanceof AuthenticationException
                || $e instanceof AuthorizationException
                || $e instanceof HttpExceptionInterface
                || $e instanceof \App\Exceptions\BusinessRuleException
                || $e instanceof \App\Services\PaymentDeclined;

            return $handled ? null : response()->json(['message' => 'Server error.', 'code' => 'server_error'], 500);
        });
    })->create();
