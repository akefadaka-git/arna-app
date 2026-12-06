<?php

declare(strict_types=1);

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

$apiRoot = getenv('ARNA_API_ROOT');
if (!$apiRoot || !is_file($apiRoot.'/vendor/autoload.php')) {
    throw new RuntimeException('ARNA_API_ROOT must point to the pinned API checkout.');
}
require $apiRoot.'/vendor/autoload.php';
$app = require $apiRoot.'/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$fixturePath = getenv('ARNA_ELECTION_FIXTURE_FILE');
if (!$fixturePath || !is_file($fixturePath)) {
    throw new RuntimeException('The runner-local election fixture is missing.');
}
$fixture = [];
foreach (file($fixturePath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
    $separator = strpos($line, '=');
    if ($separator === false) {
        throw new RuntimeException('Malformed election fixture line.');
    }
    $fixture[substr($line, 0, $separator)] = base64_decode(substr($line, $separator + 1), true);
}
$tenantId = (int) ($fixture['tenant_id'] ?? 0);
$electionId = (int) ($fixture['election_id'] ?? 0);
if ($tenantId < 1 || $electionId < 1) {
    throw new RuntimeException('Election fixture identifiers are missing.');
}

$assert = static function (bool $condition, string $message): void {
    if (!$condition) {
        throw new RuntimeException('Election lifecycle verification failed: '.$message);
    }
};

$acceptance = DB::table('governance_election_electorate_acceptances')
    ->where('tenant_id', $tenantId)->where('election_id', $electionId)->first();
$snapshot = $acceptance
    ? DB::table('governance_election_source_snapshots')->where('id', $acceptance->snapshot_id)->first()
    : null;
$claim = DB::table('governance_election_entitlement_claims')
    ->where('tenant_id', $tenantId)->where('election_id', $electionId)->first();
$credential = DB::table('governance_election_ballot_credentials')
    ->where('tenant_id', $tenantId)->where('election_id', $electionId)->first();
$ballots = DB::table('governance_election_anonymous_ballots')->where('election_id', $electionId)->get();
$box = DB::table('governance_election_ballot_boxes')
    ->where('tenant_id', $tenantId)->where('election_id', $electionId)->first();
$events = $box
    ? DB::table('governance_election_custody_events')->where('ballot_box_id', $box->id)->orderBy('sequence')->get()
    : collect();
$tallies = DB::table('governance_election_tally_records')
    ->where('tenant_id', $tenantId)->where('election_id', $electionId)->orderBy('revision')->get();
$certification = DB::table('governance_election_certifications')
    ->where('tenant_id', $tenantId)->where('election_id', $electionId)->first();

$assert($acceptance && $acceptance->state === 'accepted', 'legal electorate acceptance is not accepted');
$assert($snapshot && $snapshot->electorate_state === 'blocked_unverified', 'technical snapshot must remain blocked_unverified');
$assert($claim && $claim->status === 'consumed', 'the single entitlement was not consumed');
$assert($credential && $credential->status === 'consumed', 'the one-time credential was not consumed');
$assert($ballots->count() === 1 && $ballots[0]->ballot_state === 'cast', 'expected exactly one anonymous cast ballot');
$assert($box && $box->state === 'closed', 'ballot box is not closed');
$assert($events->count() === 4, 'expected open, custody transfer, closure proposal and closure confirmation events');
$assert($tallies->count() === 2, 'expected initial tally and linked recount');
$assert($tallies[0]->state === 'approved' && $tallies[1]->state === 'approved', 'both tally revisions must be independently approved');
$assert($tallies[1]->record_type === 'recount' && (int) $tallies[1]->parent_record_id === (int) $tallies[0]->id, 'recount is not linked to the approved initial tally');
$assert($certification && $certification->state === 'certified', 'independent certification is missing');

$previousHash = null;
foreach ($events as $index => $event) {
    $assert((int) $event->sequence === $index + 1, 'custody sequence is not contiguous');
    $assert($event->previous_hash === $previousHash, 'custody event hash chain is broken');
    $previousHash = $event->event_hash;
}

$ballotColumns = Schema::getColumnListing('governance_election_anonymous_ballots');
foreach ([
    'credential_id', 'entitlement_claim_id', 'shareholder_id', 'person_id',
    'user_id', 'voter_id', 'proxy_authorization_id', 'ip_address', 'session_id',
] as $forbidden) {
    $assert(!in_array($forbidden, $ballotColumns, true), 'anonymous ballot schema contains forbidden identity/correlation column '.$forbidden);
}
$ballot = (array) $ballots[0];
foreach (['credential_id', 'entitlement_claim_id', 'shareholder_id', 'person_id', 'user_id', 'voter_id', 'proxy_authorization_id'] as $forbidden) {
    $assert(!array_key_exists($forbidden, $ballot), 'anonymous ballot row contains forbidden field '.$forbidden);
}

fwrite(STDOUT, "PASS: accepted electorate, independent source reconciliation, consumed entitlement and credential, one anonymous ballot, closed box, four hash-linked custody events, approved tally, linked approved recount and independent certification.\n");
fwrite(STDOUT, "PASS: anonymous ballot schema and stored row contain no voter, shareholder, entitlement or credential identity columns.\n");
