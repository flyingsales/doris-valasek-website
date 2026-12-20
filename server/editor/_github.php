<?php
// Liest und speichert Inhalte direkt über die GitHub-Schnittstelle (ohne Programmaufrufe auf dem Server).
// Der Schlüssel steht in PRIVAT/config.php und gilt nur für dieses eine Repo («Contents: Read and write»).
declare(strict_types=1);

final class GithubFehler extends RuntimeException {}

final class Github {
    private array $c;
    private string $cache;

    public function __construct() {
        $datei = PRIVAT . '/config.php';
        if (!is_file($datei)) throw new GithubFehler('config.php fehlt');
        $this->c = (require $datei) + ['repo' => 'flyingsales/doris-valasek-website', 'zweig' => 'main', 'api' => 'https://api.github.com'];
        if (empty($this->c['token'])) throw new GithubFehler('Schlüssel fehlt');
        $this->cache = PRIVAT . '/cache';
        if (!is_dir($this->cache)) mkdir($this->cache, 0700);
    }

    private function verbindung(string $methode, string $pfad, ?array $inhalt = null): CurlHandle {
        $ch = curl_init($this->c['api'] . '/repos/' . $this->c['repo'] . $pfad);
        curl_setopt_array($ch, [
            CURLOPT_CUSTOMREQUEST => $methode, CURLOPT_RETURNTRANSFER => true, CURLOPT_CONNECTTIMEOUT => 10, CURLOPT_TIMEOUT => 40,
            CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $this->c['token'], 'Accept: application/vnd.github+json', 'X-GitHub-Api-Version: 2022-11-28', 'Content-Type: application/json', 'User-Agent: website-editor'],
        ]);
        if ($inhalt !== null) curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($inhalt, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));
        return $ch;
    }
    private function auswerten(CurlHandle $ch, string|false|null $antwort, string $was): array {
        $code = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $d = is_string($antwort) ? json_decode($antwort, true) : null;
        if ($code < 200 || $code > 299 || !is_array($d)) throw new GithubFehler("$was: HTTP $code " . ($d['message'] ?? curl_error($ch)), $code);
        return $d;
    }
    private function frage(string $methode, string $pfad, ?array $inhalt = null): array {
        $ch = $this->verbindung($methode, $pfad, $inhalt);
        return $this->auswerten($ch, curl_exec($ch), "$methode " . strtok($pfad, '?'));
    }

    private function spitze(): string { return $this->frage('GET', '/git/ref/heads/' . $this->c['zweig'])['object']['sha']; }

    /** Alle Dateien des Zweigs: Pfad => [sha, size]; höchstens 20 Sekunden alt */
    public function dateien(bool $frisch = false): array {
        $f = $this->cache . '/baum.json';
        if (!$frisch && is_file($f) && time() - filemtime($f) < 20) {
            $d = json_decode((string)file_get_contents($f), true);
            if (is_array($d)) return $d;
        }
        $b = $this->frage('GET', '/git/trees/' . $this->spitze() . '?recursive=1');
        if (!empty($b['truncated'])) throw new GithubFehler('Dateiliste unvollständig');
        $d = [];
        foreach ($b['tree'] as $e) if ($e['type'] === 'blob') $d[$e['path']] = ['sha' => $e['sha'], 'size' => $e['size'] ?? 0];
        file_put_contents($f, json_encode($d), LOCK_EX);
        return $d;
    }

    /** Inhalte zu Prüfsummen laden, mehrere gleichzeitig. Inhalte ändern sich zu einer Prüfsumme nie, darum dauerhaft zwischengespeichert. */
    public function inhalte(array $shas): array {
        $out = []; $offen = [];
        foreach (array_unique($shas) as $sha) {
            if (!preg_match('/^[a-f0-9]{40,64}$/', $sha)) throw new GithubFehler('Ungültige Prüfsumme');
            $f = $this->cache . '/' . $sha;
            if (is_file($f)) $out[$sha] = (string)file_get_contents($f); else $offen[] = $sha;
        }
        foreach (array_chunk($offen, 8) as $gruppe) {
            $m = curl_multi_init(); $chs = [];
            foreach ($gruppe as $sha) { $chs[$sha] = $this->verbindung('GET', "/git/blobs/$sha"); curl_multi_add_handle($m, $chs[$sha]); }
            do { $st = curl_multi_exec($m, $laeuft); if ($laeuft) curl_multi_select($m, 1.0); } while ($laeuft && $st === CURLM_OK);
            foreach ($chs as $sha => $ch) {
                $d = $this->auswerten($ch, curl_multi_getcontent($ch), 'GET /git/blobs');
                $out[$sha] = (string)base64_decode($d['content']);
                $tmp = $this->cache . '/' . $sha . '.' . bin2hex(random_bytes(4));
                if (file_put_contents($tmp, $out[$sha]) !== false) rename($tmp, $this->cache . '/' . $sha);
                curl_multi_remove_handle($m, $ch);
            }
            curl_multi_close($m);
        }
        return $out;
    }

    /** Mehrere Dateien in einem Schritt speichern. Gibt false zurück, wenn sich nichts geändert hat. */
    public function speichern(array $neu, string $nachricht): bool {
        $blobs = [];
        for ($versuch = 1; ; $versuch++) {
            $alt = $this->dateien(true);
            $baum = [];
            foreach ($neu as $pfad => $inhalt) {
                if (($alt[$pfad]['sha'] ?? '') === sha1('blob ' . strlen($inhalt) . "\0" . $inhalt)) continue;
                $blobs[$pfad] ??= $this->frage('POST', '/git/blobs', ['content' => base64_encode($inhalt), 'encoding' => 'base64'])['sha'];
                $baum[] = ['path' => $pfad, 'mode' => '100644', 'type' => 'blob', 'sha' => $blobs[$pfad]];
            }
            if (!$baum) return false;
            $eltern = $this->spitze();
            $basis = $this->frage('GET', "/git/commits/$eltern")['tree']['sha'];
            $b = $this->frage('POST', '/git/trees', ['base_tree' => $basis, 'tree' => $baum]);
            $commit = $this->frage('POST', '/git/commits', ['message' => $nachricht, 'tree' => $b['sha'], 'parents' => [$eltern]]);
            try {
                $this->frage('PATCH', '/git/refs/heads/' . $this->c['zweig'], ['sha' => $commit['sha'], 'force' => false]);
            } catch (GithubFehler $e) {
                // Jemand war schneller (z. B. der Montagslauf): mit dem neuen Stand nochmals
                if ($versuch < 3 && in_array($e->getCode(), [409, 422], true)) { usleep(300000); continue; }
                throw $e;
            }
            @unlink($this->cache . '/baum.json');
            return true;
        }
    }
}
