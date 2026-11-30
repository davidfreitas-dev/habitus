<?php

declare(strict_types=1);

namespace Tests\Functional\Api\V1\Habits;

use App\Domain\Entity\Person;
use App\Domain\Entity\Role;
use App\Domain\Entity\User;
use App\Domain\Repository\PersonRepositoryInterface;
use App\Domain\Repository\RoleRepositoryInterface;
use App\Domain\Repository\UserRepositoryInterface;
use App\Domain\ValueObject\CpfCnpj;
use Faker\Factory;
use Fig\Http\Message\StatusCodeInterface;
use Tests\Functional\FunctionalTestCase;

class DeleteAllHabitsTest extends FunctionalTestCase
{
    private UserRepositoryInterface $userRepository;

    private PersonRepositoryInterface $personRepository;

    private RoleRepositoryInterface $roleRepository;

    private \Faker\Generator $faker;

    private User $testUser;

    private string $accessToken;

    protected function setUp(): void
    {
        parent::setUp();
        $this->userRepository = $this->app->getContainer()->get(UserRepositoryInterface::class);
        $this->personRepository = $this->app->getContainer()->get(PersonRepositoryInterface::class);
        $this->roleRepository = $this->app->getContainer()->get(RoleRepositoryInterface::class);
        $this->faker = Factory::create('pt_BR');

        $this->testUser = $this->createTestUser('deleteall@example.com', $this->faker->cpf());
        $this->accessToken = $this->getAccessToken($this->testUser->getEmail(), 'password123');
    }

    public function testDeleteAllHabitsRemovesUserHabitsAndMarksWhileKeepingAccount(): void
    {
        $habitId1 = $this->createHabit($this->accessToken, 'Beber 2L de água', [0, 1, 2, 3, 4, 5, 6]);
        $habitId2 = $this->createHabit($this->accessToken, 'Meditar 10 minutos', [1, 3, 5]);

        $today = new \DateTimeImmutable()->format('Y-m-d');
        $this->toggleHabit($this->accessToken, $habitId1, $today);

        // Cria outro usuário para garantir isolamento
        $otherUser = $this->createTestUser('other.user@example.com', $this->faker->cpf());
        $otherToken = $this->getAccessToken($otherUser->getEmail(), 'password123');
        $otherHabitId = $this->createHabit($otherToken, 'Hábito do outro usuário', [1, 2]);
        $this->toggleHabit($otherToken, $otherHabitId, $today);

        // Popula caches de leitura antes de limpar
        $this->sendRequest('GET', '/api/v1/habits', [], ['Authorization' => 'Bearer ' . $this->accessToken]);
        $this->sendRequest('GET', '/api/v1/habits/summary', [], ['Authorization' => 'Bearer ' . $this->accessToken]);

        // Act
        $response = $this->sendRequest(
            'DELETE',
            '/api/v1/habits',
            ['password' => 'password123'],
            ['Authorization' => 'Bearer ' . $this->accessToken],
        );

        // Assert
        $this->assertEquals(StatusCodeInterface::STATUS_NO_CONTENT, $response->getStatusCode());

        // Hábitos e marcações do usuário foram removidos no banco
        $pdo = $this->app->getContainer()->get(\PDO::class);
        $stmtHabits = $pdo->prepare('SELECT COUNT(*) FROM habits WHERE user_id = :user_id');
        $stmtHabits->execute(['user_id' => $this->testUser->getId()]);
        $this->assertEquals(0, (int) $stmtHabits->fetchColumn());

        $stmtDayHabits = $pdo->prepare('SELECT COUNT(*) FROM day_habits WHERE habit_id IN (:id1, :id2)');
        $stmtDayHabits->execute(['id1' => $habitId1, 'id2' => $habitId2]);
        $this->assertEquals(0, (int) $stmtDayHabits->fetchColumn());

        // Conta do usuário continua ativa e acessível
        $profileResponse = $this->sendRequest('GET', '/api/v1/profile', [], [
            'Authorization' => 'Bearer ' . $this->accessToken,
        ]);
        $this->assertEquals(StatusCodeInterface::STATUS_OK, $profileResponse->getStatusCode());

        // Cache foi invalidado: lista vem vazia e permite criar hábito com mesmo título anterior
        $listResponse = $this->sendRequest('GET', '/api/v1/habits', [], [
            'Authorization' => 'Bearer ' . $this->accessToken,
        ]);
        $listResponse->getBody()->rewind();
        $listBody = json_decode((string) $listResponse->getBody(), true);
        $this->assertEquals([], $listBody['data'] ?? []);

        $recreatedId = $this->createHabit($this->accessToken, 'Beber 2L de água', [1, 2]);
        $this->assertGreaterThan(0, $recreatedId);

        // Outro usuário mantém seus dados intactos
        $stmtOther = $pdo->prepare('SELECT COUNT(*) FROM habits WHERE user_id = :user_id');
        $stmtOther->execute(['user_id' => $otherUser->getId()]);
        $this->assertEquals(1, (int) $stmtOther->fetchColumn());
    }

    public function testDeleteAllHabitsReturnsNoContentWhenUserHasNoHabits(): void
    {
        $response = $this->sendRequest(
            'DELETE',
            '/api/v1/habits',
            ['password' => 'password123'],
            ['Authorization' => 'Bearer ' . $this->accessToken],
        );

        $this->assertEquals(StatusCodeInterface::STATUS_NO_CONTENT, $response->getStatusCode());
    }

    public function testDeleteAllHabitsFailsWhenPasswordIsMissing(): void
    {
        $this->createHabit($this->accessToken, 'Hábito preservado', [1, 2]);

        $response = $this->sendRequest(
            'DELETE',
            '/api/v1/habits',
            [],
            ['Authorization' => 'Bearer ' . $this->accessToken],
        );

        $this->assertEquals(StatusCodeInterface::STATUS_BAD_REQUEST, $response->getStatusCode());

        $pdo = $this->app->getContainer()->get(\PDO::class);
        $stmt = $pdo->prepare('SELECT COUNT(*) FROM habits WHERE user_id = :user_id');
        $stmt->execute(['user_id' => $this->testUser->getId()]);
        $this->assertEquals(1, (int) $stmt->fetchColumn());
    }

    public function testDeleteAllHabitsFailsWhenPasswordIsIncorrect(): void
    {
        $this->createHabit($this->accessToken, 'Hábito preservado', [1, 2]);

        $response = $this->sendRequest(
            'DELETE',
            '/api/v1/habits',
            ['password' => 'wrong_password'],
            ['Authorization' => 'Bearer ' . $this->accessToken],
        );

        $this->assertEquals(StatusCodeInterface::STATUS_BAD_REQUEST, $response->getStatusCode());

        $response->getBody()->rewind();
        $body = json_decode((string) $response->getBody(), true);
        $this->assertEquals('A senha informada não confere.', $body['message']);

        $pdo = $this->app->getContainer()->get(\PDO::class);
        $stmt = $pdo->prepare('SELECT COUNT(*) FROM habits WHERE user_id = :user_id');
        $stmt->execute(['user_id' => $this->testUser->getId()]);
        $this->assertEquals(1, (int) $stmt->fetchColumn());
    }

    public function testDeleteAllHabitsWithoutAuthenticationReturnsUnauthorized(): void
    {
        $response = $this->sendRequest('DELETE', '/api/v1/habits', ['password' => 'password123']);

        $this->assertEquals(StatusCodeInterface::STATUS_UNAUTHORIZED, $response->getStatusCode());
    }

    private function createTestUser(string $email, string $cpfcnpj): User
    {
        $hashedPassword = password_hash('password123', PASSWORD_DEFAULT);

        $person = new Person(
            name: $this->faker->name(),
            email: $email,
            cpfcnpj: CpfCnpj::fromString($cpfcnpj),
        );
        $person = $this->personRepository->create($person);

        $role = $this->roleRepository->findByName('user');
        if (!$role instanceof Role) {
            throw new \RuntimeException("Perfil 'user' não encontrado no banco de dados.");
        }

        $user = new User(
            person: $person,
            role: $role,
            password: $hashedPassword,
            isActive: true,
            isVerified: true,
        );

        return $this->userRepository->create($user);
    }

    private function getAccessToken(string $email, string $password): string
    {
        $response = $this->sendRequest('POST', '/api/v1/auth/login', [
            'email' => $email,
            'password' => $password,
        ]);

        $response->getBody()->rewind();
        $body = json_decode((string) $response->getBody(), true);

        return $body['data']['access_token'];
    }

    private function createHabit(string $token, string $title, array $weekDays): int
    {
        $response = $this->sendRequest('POST', '/api/v1/habits', [
            'title' => $title,
            'week_days' => $weekDays,
            'created_at' => new \DateTimeImmutable()->format('Y-m-d H:i:s'),
        ], [
            'Authorization' => 'Bearer ' . $token,
        ]);

        $this->assertEquals(StatusCodeInterface::STATUS_CREATED, $response->getStatusCode());
        $response->getBody()->rewind();
        $body = json_decode((string) $response->getBody(), true);

        return (int) $body['data']['id'];
    }

    private function toggleHabit(string $token, int $habitId, string $date): void
    {
        $response = $this->sendRequest('PATCH', '/api/v1/habits/' . $habitId . '/toggle', [
            'date' => $date,
        ], [
            'Authorization' => 'Bearer ' . $token,
        ]);

        $this->assertEquals(StatusCodeInterface::STATUS_OK, $response->getStatusCode());
    }
}
