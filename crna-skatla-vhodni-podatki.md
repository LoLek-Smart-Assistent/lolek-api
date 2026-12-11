# Črna škatla – ekvivalenčni razredi in mejne vrednosti

Obe tehniki sta uporabljeni pri TC-001, TC-004 in TC-006. Testi pošljejo zahteve HTTP ter preverijo status, telo odgovora in pri prijavi tudi piškotke. Pravila izhajajo iz navedenih krmilnikov. Uporabljamo trivrednostno analizo po §5.2.3.2. Za vsako izbrano mejo preverimo vrednost na meji in po eno sosednjo vrednost na vsaki strani v navedeni domeni. Posebej označeni primeri preverjajo še druge ekvivalenčne razrede.

## TC-001 – Dolžina in pravilnost gesla pri prijavi

**Pravila za vnos.** E-poštni naslov je vedno `tester@example.com` in pripada pripravljenemu uporabniku z geslom `a`. Prazno geslo povzroči HTTP 400. Pri nepraznem geslu se preverijo poverilnice. Ujemanje vrne HTTP 200 in oba prijavna piškotka, neujemanje pa HTTP 401. Predmet analize je prijava obstoječega uporabnika. Geslo z enim znakom je pripravljena testna vrednost.

**Merilo meje.** Število znakov v geslu. Najmanjša dolžina nepraznega niza je 1, zato s korakom enega znaka preizkusimo dolžine 0, 1 in 2. Pri dolžinah 1 in 2 uporabimo napačni gesli, da pri obeh preverimo isti odziv po prehodu preverjanja nepraznosti. Uspešno prijavo izvedemo ločeno.

| Primer | Vhod | Razred | Mejna vrednost | Pričakovani rezultat |
| --- | --- | --- | --- | --- |
| TC-001a | `""` | Prazno geslo | 0, tik pod mejo | HTTP 400, `Email and password are required.`, brez prijavnih piškotkov |
| TC-001c | `"b"` | Neprazno geslo, ki se razlikuje | 1, na meji | HTTP 401, `Invalid email or password`, brez prijavnih piškotkov |
| TC-001 | `"a"` | Neprazno geslo, ki se ujema | Ločeno preverjanje pravilnega gesla | HTTP 200, pričakovani uporabnik ter piškotka `lolek-token` in `lolek-refresh-token` z atributom `HttpOnly` |
| TC-001b | `"ab"` | Neprazno geslo, ki se razlikuje | 2, tik nad mejo | HTTP 401, `Invalid email or password`, brez prijavnih piškotkov |

Vir in avtomatizacija: [krmilnik prijave](src/controllers/authController.ts), [storitev prijave](src/services/authService.ts), [TC-001](test/tc-001-login.test.cjs).

## TC-004 – Število imen prvakov za priporočila Mayhem

**Pravila za vnos.** API sprejme imena prek `champion` ali `champions`. Po razdelitvi po vejicah, obrezovanju presledkov in odstranitvi praznih vrednosti ter natančnih dvojnikov mora ostati vsaj eno ime. Prazna izbira vrne HTTP 400. Pri vsaj enem imenu API vrne HTTP 200 in poišče priporočila ne glede na velikost črk. Imena brez zapisa navede v `notFoundChampions`. Pripravljena baza vsebuje po en zapis za Ahri in Jinx.

**Merilo meje.** Najmanjše dovoljeno število preostalih imen je 1. S korakom enega imena preizkusimo 0, 1 in 2. Pri enem imenu preverimo tudi ločena razreda znanega in neznanega prvaka.

| Primer | Vhod | Razred | Mejna vrednost | Pričakovani rezultat |
| --- | --- | --- | --- | --- |
| TC-004a | Brez parametrov | Prazna izbira | 0, tik pod mejo | HTTP 400, sporočilo zahteva vsaj eno ime |
| TC-004b | `champion=Ahri` | Vsa zahtevana imena obstajajo | 1, na meji | HTTP 200, `foundCount: 1`, rezultat za Ahri, `notFoundChampions: []` |
| TC-004c | `champion=NeznaniPrvak` | Zahtevano ime nima zapisa | 1, na meji | HTTP 200, `foundCount: 0`, `results: []`, `notFoundChampions: ["NeznaniPrvak"]` |
| TC-004d | `champion=Ahri&champion=NeznaniPrvak` | Nekatera zahtevana imena obstajajo | Dodatni predstavnik | HTTP 200, `foundCount: 1`, rezultat za Ahri, `notFoundChampions: ["NeznaniPrvak"]` |
| TC-004 | `champion=ahri&champion=Jinx` | Vsa zahtevana imena obstajajo | 2, tik nad mejo | HTTP 200, `foundCount: 2`, rezultata za Ahri in Jinx, `notFoundChampions: []` |

Vir in avtomatizacija: [krmilnik predmetov](src/controllers/itemsController.ts), [TC-004](test/tc-004-mayhem-recommendations.test.cjs).

## TC-006 – Številski vnos trajanja ročno dodane tekme

**Pravila za vnos.** Prijavljen uporabnik pošlje `POST /played-matches/custom`. Fiksni podatki so `gameMode: "CLASSIC"`, `winnerTeamId: "100"` in `teams: [{"teamId":"100","won":true,"players":[]}]`. API pretvori `durationSeconds` v število. Če je pretvorjena vrednost končna in nenegativna, vrne HTTP 201 in shrani trajanje, zaokroženo navzdol na cele sekunde. Negativna vrednost ali pretvorba, ki ne da končnega števila, vrne HTTP 400. Mejo 0 preverjamo v domeni celih sekund s korakom ene sekunde, ker se trajanje shranjuje v celih sekundah. Primer `1.5` preverja zaokroževanje navzdol. Decimalne vrednosti tik ob ničli so zunaj obsega te mejne analize.

| Primer | `durationSeconds` v JSON | Razred | Mejna vrednost | Pričakovani rezultat |
| --- | --- | --- | --- | --- |
| TC-006a | `-1` | Negativno število | Tik pod mejo | HTTP 400 |
| TC-006b | `0` | Nenegativno celo število | Na meji | HTTP 201, trajanje 0 |
| TC-006c | `1` | Nenegativno celo število | Tik nad mejo | HTTP 201, trajanje 1 |
| TC-006d | `1.5` | Nenegativno decimalno število | Dodatni predstavnik | HTTP 201, trajanje 1 |
| TC-006e | `"abc"` | Pretvorba ne da končnega števila | Dodatni predstavnik | HTTP 400 |
| TC-006f | Polje izpuščeno | Pretvorba ne da končnega števila | Dodatni predstavnik | HTTP 400 |

Pri vseh odgovorih HTTP 400 mora telo vsebovati `{"error":"durationSeconds must be a non-negative number."}`. Test uporablja začasnega uporabnika in zbirke v začasni bazi, ki se po izvedbi izbriše.

Vir in avtomatizacija: [krmilnik odigranih tekem](src/controllers/playedMatchController.ts), [TC-006](test/tc-006-custom-match-duration.test.cjs).

## Sledljivost ekvivalenčnih razredov (§5.2.1)

| Element pokritosti | Ekvivalenčni razred | Test |
| --- | --- | --- |
| TCI-01-E1 | Prazno geslo | TC-001a |
| TCI-01-E2 | Neprazno pravilno geslo | TC-001 |
| TCI-01-E3 | Neprazno napačno geslo | TC-001c, TC-001b |
| TCI-04-E1 | Prazna izbira imen | TC-004a |
| TCI-04-E2 | Vsa zahtevana imena obstajajo | TC-004b, TC-004 |
| TCI-04-E3 | Nobeno zahtevano ime ne obstaja | TC-004c |
| TCI-04-E4 | Obstaja le del zahtevanih imen | TC-004d |
| TCI-06-E1 | Negativno število | TC-006a |
| TCI-06-E2 | Nenegativno celo število | TC-006b, TC-006c |
| TCI-06-E3 | Nenegativno necelo število | TC-006d |
| TCI-06-E4 | Pretvorba ne da končnega števila | TC-006e, TC-006f |

## Sledljivost mejnih vrednosti (§5.2.3)

| Elementi pokritosti | Vrednosti pod mejo, na meji in nad mejo | Pripadajoči testi v istem vrstnem redu |
| --- | --- | --- |
| TCI-01-M1, TCI-01-M2, TCI-01-M3 | 0, 1, 2 znaka | TC-001a, TC-001c, TC-001b |
| TCI-04-M1, TCI-04-M2, TCI-04-M3 | 0, 1, 2 imeni | TC-004a, TC-004b, TC-004 |
| TCI-06-M1, TCI-06-M2, TCI-06-M3 | −1, 0, 1 sekunda | TC-006a, TC-006b, TC-006c |

## Dosežena pokritost (§§6.2.1 in 6.2.3)

Pokritost je izračunana kot število elementov, pokritih z izvedenimi testi, deljeno s številom identificiranih elementov. Različne mejne vrednosti štejemo znotraj vsakega vhoda. Zadnji lokalni `npm test` je uspešno izvedel vseh 6 primerov in 16 podprimerov.

| Primer | Izvedeni ekvivalenčni razredi | Izvedene različne mejne vrednosti |
| --- | --- | --- |
| TC-001 | 3/3 | 3/3 |
| TC-004 | 4/4 | 3/3 |
| TC-006 | 4/4 | 3/3 |
| **Skupaj** | **11/11 (100 %)** | **9/9 (100 %)** |

Deleža veljata za dokumentirane razrede in izbrane meje teh treh vhodov.
