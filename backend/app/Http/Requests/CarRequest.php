<?php
namespace App\Http\Requests;

use App\Enums\BodyType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CarRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        $bound = $this->route('car');
        $id = $bound instanceof \App\Models\Car ? $bound->id : null;
        $req = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'brand_id' => [$req, 'integer', 'exists:brands,id'],
            'model' => [$req, 'string', 'max:80'],
            'trim' => ['nullable', 'string', 'max:80'],
            'year' => [$req, 'integer', 'between:1990,'.(now()->year + 1)],
            'body_type' => [$req, Rule::enum(BodyType::class)],
            'fuel_type' => [$req, Rule::in(['petrol', 'diesel', 'hybrid', 'electric'])],
            'transmission' => [$req, Rule::in(['automatic', 'manual'])],
            'drivetrain' => ['nullable', Rule::in(['FWD', 'RWD', 'AWD', '4WD'])],
            'condition' => [$req, Rule::in(['new', 'used'])],
            'mileage' => [$req, 'integer', 'min:0', 'max:1000000'],
            'price' => [$req, 'numeric', 'min:500', 'max:5000000'], // dollars in, cents stored
            'color' => [$req, 'string', 'max:40'],
            'color_hex' => ['nullable', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'horsepower' => ['nullable', 'integer', 'between:20,2000'],
            'engine_liters' => ['nullable', 'numeric', 'between:0.6,9'],
            'range_miles' => ['nullable', 'integer', 'between:20,800'],
            'vin' => [$req, 'string', 'size:17', 'regex:/^[A-HJ-NPR-Z0-9]{17}$/', Rule::unique('cars', 'vin')->ignore($id)],
            'featured' => ['sometimes', 'boolean'],
            'description' => [$req, 'string', 'max:5000'],
            'features' => ['nullable', 'array', 'max:40'],
            'features.*' => ['string', 'max:60'],
            'published' => ['sometimes', 'boolean'],
        ];
    }
}
