# Admin Playtest
Produktionsbygget innehåller två fristående spel. Startsidan laddar inte playtestets kod eller dess sparningar. Knappen leder till samma webbplats under /admin-playtest/index.html, där PIN-dialogen öppnas direkt. PIN är en lokal spelspärr, inte autentisering av konton eller privata data.

Byggskriptet applicerar numrerade patchar på en temporär kopia. 01–03 är de speltestade funktionerna från det fristående playtestet. 04 hanterar PIN-klick och 05 isolerar den webbpublicerade versionen från ordinarie sparnycklar och modeller.
