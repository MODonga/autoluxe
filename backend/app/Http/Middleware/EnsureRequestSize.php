<?php
namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Rejects an oversized body before PHP or the framework has to parse it.
 *
 * PHP drops a body larger than post_max_size and leaves an empty request behind, so the app
 * would validate nothing and answer as if the client had sent no data (and on a misconfigured
 * host, print a startup warning into the response). A deterministic 413 is better.
 */
class EnsureRequestSize
{
    public function handle(Request $request, Closure $next): Response
    {
        $max = (int) config('shop.max_request_bytes', 1048576);
        $length = (int) ($request->server('CONTENT_LENGTH') ?? 0);

        if ($max > 0 && $length > $max) {
            return response()->json([
                'message' => 'Request body too large.',
                'code' => 'payload_too_large',
                'max_bytes' => $max,
            ], 413);
        }

        return $next($request);
    }
}
