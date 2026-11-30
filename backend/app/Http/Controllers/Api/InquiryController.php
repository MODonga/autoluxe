<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\InquiryRequest;
use App\Models\Inquiry;
use Illuminate\Http\JsonResponse;

class InquiryController extends Controller
{
    public function store(InquiryRequest $request): JsonResponse
    {
        Inquiry::create($request->safe()->only(['car_id', 'name', 'email', 'message']) + [
            'user_id' => auth('sanctum')->id(),
            'ip' => $request->ip(),
        ]);

        return response()->json(['message' => 'Thanks, we will reply within one business day.'], 201);
    }
}
