<?php

declare(strict_types=1);

namespace Tests\Unit\Application\UseCase;

use App\Application\DTO\Habit\DeleteAllHabitsRequestDTO;
use App\Application\UseCase\DeleteAllHabitsUseCase;
use App\Domain\Entity\User;
use App\Domain\Exception\NotFoundException;
use App\Domain\Exception\ValidationException;
use App\Domain\Repository\HabitRepositoryInterface;
use App\Domain\Repository\UserRepositoryInterface;
use App\Infrastructure\Security\PasswordHasher;
use PHPUnit\Framework\MockObject\MockObject;
use Tests\TestCase;

class DeleteAllHabitsUseCaseTest extends TestCase
{
    private HabitRepositoryInterface&MockObject $habitRepository;

    private UserRepositoryInterface&MockObject $userRepository;

    private PasswordHasher&MockObject $passwordHasher;

    private DeleteAllHabitsUseCase $deleteAllHabitsUseCase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->habitRepository = $this->createMock(HabitRepositoryInterface::class);
        $this->userRepository = $this->createMock(UserRepositoryInterface::class);
        $this->passwordHasher = $this->createMock(PasswordHasher::class);

        $this->deleteAllHabitsUseCase = new DeleteAllHabitsUseCase(
            $this->habitRepository,
            $this->userRepository,
            $this->passwordHasher,
        );
    }

    public function testShouldDeleteAllHabitsSuccessfullyWhenPasswordMatches(): void
    {
        $userId = 1;
        $dto = new DeleteAllHabitsRequestDTO('password123');

        /** @var User&MockObject $user */
        $user = $this->createMock(User::class);
        $user->method('getId')->willReturn($userId);
        $user->method('getPassword')->willReturn('hashed_password');

        $this->userRepository->expects($this->once())
            ->method('findById')
            ->with($userId)
            ->willReturn($user);

        $this->passwordHasher->expects($this->once())
            ->method('verify')
            ->with('password123', 'hashed_password')
            ->willReturn(true);

        $this->habitRepository->expects($this->once())
            ->method('deleteAllByUserId')
            ->with($userId)
            ->willReturn(3);

        $this->deleteAllHabitsUseCase->execute($dto, $userId);
    }

    public function testShouldThrowNotFoundExceptionIfUserNotFound(): void
    {
        $this->expectException(NotFoundException::class);
        $this->expectExceptionMessage('Usuário não encontrado.');

        $userId = 999;
        $dto = new DeleteAllHabitsRequestDTO('password123');

        $this->userRepository->expects($this->once())
            ->method('findById')
            ->with($userId)
            ->willReturn(null);

        $this->passwordHasher->expects($this->never())->method('verify');
        $this->habitRepository->expects($this->never())->method('deleteAllByUserId');

        $this->deleteAllHabitsUseCase->execute($dto, $userId);
    }

    public function testShouldThrowValidationExceptionIfPasswordDoesNotMatch(): void
    {
        $this->expectException(ValidationException::class);
        $this->expectExceptionMessage('A senha informada não confere.');

        $userId = 1;
        $dto = new DeleteAllHabitsRequestDTO('wrong_password');

        /** @var User&MockObject $user */
        $user = $this->createMock(User::class);
        $user->method('getId')->willReturn($userId);
        $user->method('getPassword')->willReturn('hashed_password');

        $this->userRepository->expects($this->once())
            ->method('findById')
            ->with($userId)
            ->willReturn($user);

        $this->passwordHasher->expects($this->once())
            ->method('verify')
            ->with('wrong_password', 'hashed_password')
            ->willReturn(false);

        $this->habitRepository->expects($this->never())->method('deleteAllByUserId');

        $this->deleteAllHabitsUseCase->execute($dto, $userId);
    }
}
