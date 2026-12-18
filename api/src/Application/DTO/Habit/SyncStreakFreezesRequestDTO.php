<?php

declare(strict_types=1);

namespace App\Application\DTO\Habit;

use Symfony\Component\Validator\Constraints as Assert;

readonly class SyncStreakFreezesRequestDTO
{
    /**
     * @param string[] $frozenDates
     */
    public function __construct(
        #[Assert\Type('array')]
        #[Assert\All([
            new Assert\Type('string'),
            new Assert\Regex(
                pattern: '/^\d{4}-\d{2}-\d{2}$/',
                message: 'Cada data congelada deve estar no formato YYYY-MM-DD.'
            ),
        ])]
        public array $frozenDates = [],
    ) {
    }

    /**
     * @param array<string, mixed> $data
     */
    public static function fromArray(array $data): self
    {
        $rawDates = $data['frozen_dates'] ?? [];
        $dates = is_array($rawDates)
            ? array_values(array_filter($rawDates, static fn (mixed $item): bool => is_string($item)))
            : [];

        return new self($dates);
    }
}
