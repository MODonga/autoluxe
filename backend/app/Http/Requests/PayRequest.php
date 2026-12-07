<?php
namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class PayRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'card_number' => ['required', 'string', 'regex:/^[0-9 ]{13,23}$/'],
            'exp_month' => ['required', 'integer', 'between:1,12'],
            'exp_year' => ['required', 'integer', 'min:'.now()->year, 'max:'.(now()->year + 20)],
            'cvc' => ['required', 'digits_between:3,4'],
        ];
    }

    /** @return array<int, callable> */
    public function after(): array
    {
        return [function ($v) {
            if (! $v->errors()->any()
                && (int) $this->exp_year === now()->year && (int) $this->exp_month < now()->month) {
                $v->errors()->add('exp_month', 'The card has expired.');
            }
        }];
    }
}
