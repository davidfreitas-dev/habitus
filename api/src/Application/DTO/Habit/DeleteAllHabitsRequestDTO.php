<?php

declare(strict_types=1);

namespace App\Application\DTO\Habit;

use Symfony\Component\Validator\Constraints as Assert;

class DeleteAllHabitsRequestDTO
{
    public function __construct(
        #[Assert\NotBlank(message: 'A senha é obrigatória.')]
        public readonly string $password,
    ) {
    }

    public static function fromArray(array $data): self
    {
        return new self(
            password: \is_string($data['password'] ?? null) ? $data['password'] : '',
        );
    }
}
