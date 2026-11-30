<?php
namespace App\Exceptions;

use Exception;
use Illuminate\Http\JsonResponse;

/** Expected domain failure: rendered as a clean 4xx JSON, never as a 500. */
class BusinessRuleException extends Exception
{
    public function __construct(string $message, public readonly string $errorCode = 'business_rule', public readonly int $status = 409)
    {
        parent::__construct($message);
    }

    public function render(): JsonResponse
    {
        return response()->json(['message' => $this->getMessage(), 'code' => $this->errorCode], $this->status);
    }
}
