<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Renomeia a coluna `humor` da tabela `anotacoes` para `sentimento`.
 *
 * Motivo: conceitualmente, "humor" descreve um estado que se estende por um
 * período (ex.: o humor da semana), enquanto cada anotação registra o que a
 * pessoa sente naquele momento, ou seja, um sentimento.
 *
 * Só o nome da coluna muda. O tipo (TEXT, nullable) e os valores já
 * criptografados continuam exatamente como estão: a criptografia é feita pelo
 * cast `encrypted` do model e não depende do nome da coluna, então nenhum
 * dado precisa ser recifrado.
 *
 * As verificações com hasColumn() deixam a migration segura caso ela rode
 * sobre um banco que já foi ajustado manualmente.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasColumn('anotacoes', 'humor') && ! Schema::hasColumn('anotacoes', 'sentimento')) {
            Schema::table('anotacoes', function (Blueprint $table) {
                $table->renameColumn('humor', 'sentimento');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('anotacoes', 'sentimento') && ! Schema::hasColumn('anotacoes', 'humor')) {
            Schema::table('anotacoes', function (Blueprint $table) {
                $table->renameColumn('sentimento', 'humor');
            });
        }
    }
};
