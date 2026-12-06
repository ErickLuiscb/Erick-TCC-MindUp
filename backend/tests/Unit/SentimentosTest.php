<?php

namespace Tests\Unit;

use App\Support\Sentimentos;
use Illuminate\Support\Facades\Validator;
use Tests\TestCase;

class SentimentosTest extends TestCase
{
    public function test_a_lista_tem_os_8_sentimentos_esperados(): void
    {
        $this->assertSame(
            ['feliz', 'calmo', 'neutro', 'triste', 'ansioso', 'irritado', 'cansado', 'grato'],
            Sentimentos::VALIDOS
        );
    }

    public function test_nao_ha_sentimentos_repetidos_e_todos_sao_minusculos_sem_espaco(): void
    {
        $this->assertSame(Sentimentos::VALIDOS, array_values(array_unique(Sentimentos::VALIDOS)));

        foreach (Sentimentos::VALIDOS as $sentimento) {
            $this->assertMatchesRegularExpression('/^[a-z]+$/', $sentimento);
        }
    }

    public function test_a_regra_de_validacao_e_montada_a_partir_da_lista(): void
    {
        $this->assertSame(
            'nullable|in:feliz,calmo,neutro,triste,ansioso,irritado,cansado,grato',
            Sentimentos::regraValidacao()
        );
    }

    public function test_a_regra_aceita_cada_sentimento_valido_e_o_valor_nulo(): void
    {
        $validador = fn ($valor) => Validator::make(['sentimento' => $valor], ['sentimento' => Sentimentos::regraValidacao()]);

        foreach (Sentimentos::VALIDOS as $sentimento) {
            $this->assertTrue($validador($sentimento)->passes(), "O sentimento '{$sentimento}' deveria ser aceito.");
        }

        $this->assertTrue($validador(null)->passes(), 'O sentimento é opcional.');
    }

    public function test_a_regra_recusa_sentimentos_fora_da_lista(): void
    {
        foreach (['eufórico', 'FELIZ', 'feliz ', 'qualquer'] as $invalido) {
            $v = Validator::make(['sentimento' => $invalido], ['sentimento' => Sentimentos::regraValidacao()]);

            $this->assertTrue($v->fails(), "O valor '{$invalido}' deveria ser recusado.");
        }
    }
}
