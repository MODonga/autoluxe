<?php
namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class TestDriveRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'car_id' => ['required', 'integer', 'exists:cars,id'],
            'scheduled_at' => ['required', 'date', 'after:+1 hour', 'before:+60 days'],
            'note' => ['nullable', 'string', 'max:500'],
        ];
    }
}
