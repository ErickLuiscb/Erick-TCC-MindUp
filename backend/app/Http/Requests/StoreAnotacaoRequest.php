<?php

namespace App\Http\Requests;

use App\Support\Sentimentos;
use Illuminate\Foundation\Http\FormRequest;

class StoreAnotacaoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'titulo' => 'required|string|max:100',

            'texto' => 'required|string|max:5000',

            'sentimento' => Sentimentos::regraValidacao(),
        ];
    }
}
