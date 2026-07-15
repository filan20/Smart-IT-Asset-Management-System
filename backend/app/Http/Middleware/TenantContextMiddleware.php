<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Illuminate\Support\Facades\Auth;

class TenantContextMiddleware
{
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (Auth::check()) {
            $user = Auth::user();
            if (is_null($user->tenant_id)) {
                return response()->json([
                    'message' => 'Unauthorized. Tenant context could not be resolved for this account.'
                ], 403);
            }
        }

        return $next($request);
    }
}
