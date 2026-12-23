// miras.js - miras de jogadores profissionais e o desenho delas, pixel a pixel, a partir do próprio código. Testado em test/.
// CS2: códigos de procrosshairs.com, lidos em 23/12/2026. VALORANT: miras marcadas como de time em vcrdb.net, lidas em 23/12/2026.
//
// A leitura do código do CS2 e a geometria do desenho são adaptadas de github.com/setposgg/cs2-crosshair:
//   MIT License. Copyright (c) 2026 setpos.gg
//   Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the
//   "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish,
//   distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to
//   the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions
//   of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
//   WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS
//   BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
//   CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
const PRO = {
cs2: `donk|CSGNEeqn4GjWExbuYBxJPx5DsYYqONGV7S3jWGvCB6zeGG
ZywOo|CS8OnDnEM6wxb399PxBaMStOMrBFfwGz3yicDNDndzZowM
s1mple|CStd7kL4NHNKO3VZkL8XbqadmXZpquWuDZFP62PuXb8pqj
m0NESY|CSAEKdatyxyWi78fN5TjTKEMyJ3P59VHNqrVAW7yuKT4PF
NiKo|CSwXddhGqBrC2XxYXWX3zbDnCz8e3MnDOyhaN7XKRe3Wab
XANTARES|CSbTEaGDR5GhNAifhXfx8dnavVdRCvsLSCeTDvSS8ndJQE
ropz|CSUxjvBKxbaTKG5sfdufqzDvzeAiaTuveQmT6XFOvWmvAc
kyousuke|CSkQa6Us6vXOiEEdBnUqVqBFYxQ9nphqEsdyiLbroGCySZ
w0nderful|CSnT6DSQpJDMBmnvrYd9iphetWCeFmhOGR8swTymaGSTBa
KSCERATO|CSOAprQvZsK5zjXAaEp5AV89v46yhxWzYZYwtumE8WnO6O
molodoy|CSh6cDwObZ4jahyG8EJtLvFxpLssOsqXkt4KnrpqoGCySZ
xfl0ud|CSyBbMwPtGp6CrttxFRZMTABu5qG653UOuWuB66rvF5c3Y
Spinx|CSqvLJtn4UrvzStpGJP9PjwVCYhsA44tkbwDWbeiLZKGhF
b1t|CSqvLJtn4UrvzStpGJP9PjwVCYhsA44tkbwDWbeiLZKGhF
flameZ|CSCTWJSVydL9ecJ292AFNuNd7tj4qfJTDzV34iQqryCjhj
syph0|CSHd7zrN8febbGS9hfuXX84sSnu5jjeBejqTfnypEUsfLW
NAF|CSThwkEFs63W3UmOzk7raBHcXq8kx9NN25qGS3kH5yY7tW
Techno|CSUdnJtdbNzaKNxibBFYXWpEB5ZMp46NStomWuQraAM82a
PR|CSQLSQnN7JUPt7DVEaUdCXEiFdkpzdoNmU982zydJxfY9h
dumau|CSb7uHXB989YebCcoiuafDiUKZntFPoXCVySN5sMcwOAYF
xertioN|CSyDhevm3i5QSoSziNEe9qPSRWfuSJNHijwO7XwhfhuKUU
HeavyGod|CSmvCoRjzt9i8m9x72zRBjhLtjOpHd4uMBRetab6kzJrKZ
latto|CSOrscXLqUUwGpNt8p2NpxC2CoNqWXcRQwB8vhESkpATyF
Wicadia|CSOrscXLqUUwGpNt8p2NpxC2CoNqWXcRQwB8vhESkpATyF
Magnojez|CST2tOWtDMdP3OsX5EnztdeKOSh8jYCvEboxzeZoONzu3X
Jimpphat|CSyPyLOSGxNCKGoH6EyOL4dYAtZsPLBdQtMycWzFfSjdrf
makazze|CSvtbXDE8Mp5Ek6ByGKZEQXn9e6KTinTnqCKOiMztS724T
SunPayus|CSb7uHXB989YebCcoiuafDiUKZntFPoXCVySN5sMcwOAYF
dem0n|CSM9yeif5somwBWXz5xPknj5SjSSH6vKEODqo6d4eWmv9A
khaN|CSeu5v9iWy3VWz456e2Oy5uGEraxVPeTsqVeWsktnRhjyE
Ax1Le|CSahuKeJUFyOX2SPGB9cKJpVL5qGydZHG4G42CJcb4rcnQ
HUASOPEEK|CSdp5HFntw4fQHz5fdMHqNeHunFWBoXb5jYq7JkaHHvirA
mezii|CS3RTbhMkh3ozdNePPpfcsApbWLnyrVy8993x8q5FK6DHE
Krimbo|CSsn2LzoonBqsG9aUXvSFu6Z7Hyo7ZVVcqOhpjiiJrZDzi
910|CSEdromTGM7ij4BWeDiWRhvP5pGSYTZoO3TFLyE2uKT4PF
xiELO|CST2p6kSYLuaLtnmQRu97JodVCYH4BXBoxKESO5oQjMWQj
xelex|CSWdKS87ENmh5wSFHrTwXY8JGLocAazobeohNkFn5uF85P
YEKINDAR|CS8HQyFqkQbOCTdaOQ9c2Adkh6hK3JN6UoKwiEUnJ4XsbW
ArtFr0st|CSfDpqj5JymFfjtW94a9rVKj6AhAh5cQ5fRVWATf2brZFL
malbsMd|CSV4izXsO7xSDaBTykDwWPuqX7BprEEV7PHBx9jL2RMpie
JamYoung|CSjopb9MTCdAsHoMcQxVFbmiRXXaDmJ2QOvQ5B46p6OVPH
S1ren|CSuXqDO4h2ztDCOuJVj7rsOdEsajPaMVUj7qeaWdASM5pG
Jame|CShRKw4iuRavYQumGNHdDN7dsnFhRoENMYG6L4bkXrwZCW
torzsi|CSM9yeif5somwBWXz5xPknj5SjSSH6vKEODqo6d4eWmv9A
sh1ro|CSBxKrcaLUVjhUmOKLuKNiNL9ZnKVo475iaKFOGKEDDO3Z
Zero|CSUYWGcxWCR4fyBPArTdHr5YvHUxNvFmZGKoPdAzsajzhi
fame|CSr7iWfnsDYJpFY4i6MPUXnHnjLf59p2XYffChWhi5Gvre
zorte|CS5rUkMBYihNOofnR3nyij9mH47S2GSRBuOxLEpv9toqCV
KaiR0N-|CS8jZZdWiBtTRpTuaFr5r5WHNPfyxjSvYLifWAoKcGtozA
MATYS|CS5wpCGqT3PAj234z8xiHWn5cyJELQSxqxoEkACT6QuXqk
iM|CSMtHicLQD56yYJJcoQVZMkHKJzBEFPOGqk2ZEvtnRhjyE
bLitz|CSBteVSVHmb2ARuMo6AqPGmQ3X35SmKjjDH6nczHpJyLnR
dziugss|CSOrscXLqUUwGpNt8p2NpxC2CoNqWXcRQwB8vhESkpATyF
yuurih|CSb7uHXB989YebCcoiuafDiUKZntFPoXCVySN5sMcwOAYF
EliGE|CSCB5iAWxudyYWuvJQcdj2sf6OXesJSQ9MFzthpzpN2Nym
d1Ledez|CSjuCFxmyMDR7eFaXevyQRbJBCEZcrOJUWJ2neYxx3TodP
luchov|CSDounmcVbi4TbMrjYTHCetjBDe5hDGTdaRBdvTMfePunP
tN1R|CSHMaMsuZ4tkuSMkpx6ajXU9XyuWcjcxMG5nKQKj8STPGH
dgt|CSzkTBJYf4H2OcLatV6xLpMmEaiMO79OiTicGXmRhaRqFK
magixx|CS7OUHLFkK5XZqANxWHXh4tKymopbbFjjPwO2veyqEOPLX
BELCHONOKK|CSq52VSX32MDT7BG7XZo6d3Y6R6oZxDycCthfvxfvB8mJd
try|CSBu37V3QBPmfsWZvdkZQA5BumyRYTZoO3TFLyE2uKT4PF
NertZ|CSw3CaWmBcxS4tZpp7HSRmxQzQUkEyLP26WZeSfdVHvisb
Jorko|CSb7uHXB989YebCcoiuafDiUKZntFPoXCVySN5sMcwOAYF
nin9|CSK6OkBVkhmciDB8JsB8ZStm5vjrbtN6qpDNnAS63CFNqF
sjuush|CSC5EzTFDAPWp8x5BQ3NqEGV6Ume7UpG6KXJMHADTeOSsc
TeSeS|CS7OUHLFkK5XZqANxWHXh4tKymopbbFjjPwO2veyqEOPLX
Xant3r|CSDmsWQWjTvcc3G3n7xKJ48VTL3V9vcNnOsYa7TvZLrsXG
stavn|CSWPGeYajpojH3bbuBd4qQzymN44JiquDNSTUZNxVvGZ2c
FL1T|CSNwnFVVRJS6ELiuXro3UkaHapcCniCDV6sQJ72jcAh3Jc
xKacpersky|CSEZ3sBZZL8dO2ZxRSid3TRuVApsnGN2yrRMLJLtiMb6tW
r1nkle|CSjVbYTjhXB7ox4RbL3LFxe8AfU3Nc7ki3H9dWzxLXAmHC
HObbit|CSzHcyfGcCx2WPTNPiOEf2sPBu2wXfxEUvM3r6d4eWmv9A
FalleN|CSTzoOeGZ9NB77HpY8rkXe9ASWE3MfQrxaSJRtAVuOn3EN
zont1x|CSjUSNNAY5RBt2uVjLwEDEBz9ZBtWnA8Of6HWRuZpSjtxH
woxic|CSNKVaehG52BbGmbdDH9a36Xqa82mW7JrVQAGdNWfQZASc
Boombl4|CSNPRU57bvYRiQjtazKWibCC2qjwXfxEUvM3r6d4eWmv9A
cobrazera|CSwcfU6qZc38WGMOz6VoqG3j8AJarR36sCaSaT8mH36xVO
Aleksib|CSDcomrJBKpqwRGP3676xoNKTGhHdCOaZ6xY5v5wUQHzyD
adamb|CS5JPeTtFECGFizuisK5c7PQ2tCU4UaYR83Tnd5NaEe7qi
kyxsan|CSkQa6Us6vXOiEEdBnUqVqBFYxQ9nphqEsdyiLbroGCySZ
huNter-|CS2FiEE2R8adYwabVpOWsYLQUnGORd6o2A7PZbeiLZKGhF
JT|CSZtVDdpYFR4PrmFK8t9uVG7kxhE4LVdaNiOvFse64E2ze
meyern|CSCNx67BqpBPFCxHawHL6uuWnA4mrb9DjsauA6c6zTVK9i
zweih|CSANyEEBvWt58XsCpJyJezHZeEJYvsdBTktLhFHGHkQeDS
Moseyuh|CS8JZeN59V7PbLpLXVUs2GV4ZkXTNRfxdGF6dXsfxtqpzA
ksloks|CSTqLGOBsJ9WTp2LUQ2uNHoVucw2rpXYJKajSEXrMf9dDS
robo|CSLki7PSOTDGnUsVE3aqSjwKsh4KcPrJdV5aTpFw625Vab
Mercury|CSmim8SZjSb53c6kXdwDqUAdautuVv4sMRRdonG8O2LmBZ
nafany|CSjD5zy43TAXHmGcCvZYiAaABqMZZhnknAqfoC9NB2xOym
arT|CSvfsMCShd5uL4nTGYcUtuSqy4PJRHmCU6UoT9q5FK6DHE
apEX|CSssh7Eq7kTu7WGZrLuXeiHKnYBeYVafwmHrO5YROAh3HB
karrigan|CSeCp9XMQKXwce9Qh7kx6qMFeihKGPL5Qi6saXsfxtqpzA
max|CS9z2AZNLAqMyivPrCovpbbONamLtvftja4CywchTa5S4V
rain|CSnBAzYp5uNERqbePBrROJnWAHTV5Lop7nj4yGRzEYpX5R
device|CSb7uHXB989YebCcoiuafDiUKZntFPoXCVySN5sMcwOAYF
poiii|CSqvLJtn4UrvzStpGJP9PjwVCYhsA44tkbwDWbeiLZKGhF
sirah|CSqvLJtn4UrvzStpGJP9PjwVCYhsA44tkbwDWbeiLZKGhF
Gizmy|CSb7uHXB989YebCcoiuafDiUKZntFPoXCVySN5sMcwOAYF
insani|CSDnEmzG2nnusXh2PzbNvL8uW6n3xRGDi2dMcBsGpJyLnR`,
val: `TenZ|0;s;1;P;c;5;h;0;m;1;0l;4;0o;2;0a;1;0f;0;1b;0;S;c;4;o;1
yay|0;P;h;0;f;0;0l;4;0o;0;0a;1;0f;0;1b;0
Sacy|0;P;h;0;f;0;0t;1;0l;4;0o;1;0a;1;0f;0;1t;3;1o;2;1a;1;1m;0;1f;0
Less|0;P;o;0;f;0;0t;1;0l;2;0o;0;0a;1;0f;0;1b;0
Dep|0;s;1;P;o;0.1;f;0;s;0;0t;1;0l;2;0o;1;0a;1;0f;0;1b;0
ScreaM|0;P;c;5;o;0.286;d;1;f;0;0t;0;0l;0;0o;0;0a;1;0f;0;1b;0
aspas|0;P;c;5;o;1;d;1;z;3;f;0;0b;0;1b;0
zekken|0;P;h;0;f;0;0t;1;0l;3;0o;1;0a;1;0f;0;1b;0
Cryo|0;P;c;5;h;0;f;0;0l;3;0o;2;0a;1;0f;0;1b;0
cNed|0;P;h;0;f;0;0l;5;0o;0;0a;1;0f;0;1b;0
BONECOLD|0;P;c;1;h;0;f;0;0l;2;0o;1;0a;1;0f;0;1b;0
Sinatraa|0;P;c;5;o;1;f;0;0t;1;0l;3;0a;1;0f;0;1b;0
crow|0;s;1;P;o;1;f;0;0t;1;0l;1;0o;1;0a;1;0f;0;1b;0;S;c;0;s;0.5;o;1
Derke|0;P;o;1;d;1;f;0;s;0;0t;0;0l;1;0o;0;0a;1;0f;0;1t;0;1l;1;1o;0;1a;1;1m;0;1f;0
nAts|0;P;c;1;o;1;f;0;0t;1;0l;2;0o;2;0a;1;0f;0;1b;0
zombs|0;P;h;0;f;0;0l;3;0o;2;0a;1;0f;0;1b;0
Jamppi|0;s;1;P;h;0;0t;1;0o;2;0a;1;0f;0;1t;0;1l;0;1o;0;1a;0;1m;0;1f;0;S;o;0.502
Shao|0;P;c;5;h;0;d;1;f;0;0l;4;0o;0;0a;1;0f;0;1b;0
koldamenta|0;P;c;7;h;0;f;0;0l;0;0o;4;0a;1;0f;0;1t;4;1o;1;1a;1;1m;0;1f;0
TENNN|0;P;h;0;0l;4;0o;0;0a;1;0f;0;1b;0
Jinggg|0;s;1;P;c;1;o;1;0t;1;0l;2;0o;2;0a;1;0f;0;1b;0;S;c;5
Asuna|0;P;o;1;0t;1;0l;2;0a;1;0f;0;1b;0
Lakia|0;P;h;0;0t;5;0l;1;0o;2;0a;1;0f;0;1b;0
ardiis|0;P;c;5;h;0;f;0;0t;1;0l;0;0o;0;0a;1;0f;0;1t;1;1o;1;1a;1;1m;0;1f;0
soulcas|0;s;1;P;o;1;d;1;z;3;f;0;0b;0;1b;0;S;s;0.762
JonahP|0;P;c;5;o;1;0t;1;0l;3;0o;1;0a;1;0f;0;1b;0
BuZz|0;P;c;5;o;1;f;0;0t;1;0l;2;0o;2;0a;1;0f;0;1b;0
Sheydos|0;P;c;7;t;2;o;1;d;1;f;0;0b;0;1b;0
ANGE1|0;P;c;7;h;0;f;0;0l;4;0o;0;0a;1;0f;0;1b;0
LuckeRRR|0;P;c;1;h;0;d;1;a;0.98;0b;0;1b;0
ShahZaM|0;P;c;1;o;1;f;0;0l;5;0a;0.5;0f;0;1b;0
leaf|0;P;h;0;f;0;0l;4;0o;0;0a;1;0f;0;1b;0
nivera|0;s;1;P;o;1;0t;1;0l;2;0o;2;0a;1;0f;0;1t;0;1l;0;1o;0;1a;0;S;c;1;o;0.5
nukkye|0;s;1;P;o;1;d;1;f;0;0b;0;1b;0;S;s;0.85;o;1
dicey|0;P;c;5;h;0;f;0;0t;1;0l;3;0o;1;0a;1;0f;0;1b;0
Cryocells|0;P;h;0;f;0;0l;4;0o;0;0a;1;0f;0;1b;0
Wardell|0;P;c;5;h;0;f;0;0l;4;0o;2;0a;1;0f;0;1b;0
Marved|0;P;c;1;h;0;f;0;0l;3;0o;2;0a;1;0f;0;1b;0
zeek|0;P;c;7;o;1;d;1;f;0;0b;0;1b;0
Sayaplayer|0;s;1;P;c;1;0t;1;0l;3;0o;1;0a;1;0f;0;1b;0;S;c;1;s;0.75;o;1
MaKo|0;P;c;1;o;1;f;0;0l;4;0a;1;0f;0;1b;0
Magnum|0;P;c;1;o;1;d;1;z;3;0t;0;0l;0;0o;0;0a;0;1t;0;1l;0;1a;0
Laz|0;p;0;c;1;s;1;P;o;1;f;0;m;1;0t;1;0l;3;0a;1;0f;0;1b;0;A;c;7;o;0;d;1;z;3;m;1;0t;3;0l;2;0o;0;0a;0.5;0f;0;1b;0;S;d;0
Mistic|0;P;o;1;f;0;0t;1;0l;2;0o;2;0a;1;0f;0;1b;0
L1NK|0;s;1;P;h;0;f;0;0l;4;0o;2;0a;1;0f;0;1b;0
Benkai|0;P;c;5;o;1;d;1;f;0;0t;0;0l;0;0o;0;0a;0;0f;0;1b;0
Patiphan|0;P;c;5;h;0;d;1;0t;6;0l;1;0a;1;0f;0;1b;0
valyn|0;s;1;P;h;0;f;0;0l;5;0o;0;0a;1;0f;0;1b;0
hoody|0;s;1;P;o;1;d;1;f;0;0b;0;1b;0;S;s;0.85;o;1
corey|0;P;c;5;h;0;f;0;0l;3;0o;2;0a;1;0f;0;1b;0
zander|0;P;h;0;f;0;0l;5;0o;0;0a;1;0f;0;1b;0
Redgar|0;P;c;1;h;0;f;0;0t;1;0l;4;0o;0;0a;1;0f;0;1b;0
Mixwell|0;P;h;0;f;0;0l;4;0a;1;0f;0;1b;0
SugarZ3ro|0;P;c;1;o;1;f;0;0t;1;0l;2;0o;2;0a;1;0f;0;1b;0
paTiTek|0;P;o;1;d;1;0t;0;0l;0;0o;0;0a;1;0f;0;1b;0
Subroza|0;P;c;7;o;0.715;f;0;0t;1;0l;2;0a;1;0f;0;1b;0
nitr0|0;P;t;2;o;1;0l;3;0a;1;0f;0;1b;0
Klaus|0;P;c;1;o;1;0t;1;0l;3;0o;1;0a;1;0f;0;1t;0;1l;0;1a;0
keznit|0;P;c;4;h;0;0b;0;1l;4;1o;2;1a;1;1m;0;1f;0
d4v41|0;s;1;P;h;0;0l;4;0o;2;0a;1;0f;0;1b;0
Saadhak|0;P;c;1;o;1;f;0;0l;4;0o;2;0a;1;0f;0;1b;0
hazed|0;P;c;7;h;0;f;0;0l;3;0o;2;0a;1;0f;0;1b;0
Boaster|0;P;c;1;o;1;d;1;0l;0;0o;2;0a;1;0f;0;1t;0;1l;0;1o;0;1a;0
mindfreak|0;P;c;1;o;0.723;f;0;0t;1;0l;2;0o;2;0a;1;0f;0;1b;0
trent|0;P;c;5;h;0;0l;4;0o;2;0a;1;0f;0;1a;0;1m;0;1f;0
pANcada|0;P;c;1;h;0;s;0;0l;3;0o;2;0a;1;0f;0;1b;0
Rb|0;P;c;5;h;0;f;0;0l;4;0o;2;0a;1;0f;0;1b;0
NagZ|0;P;c;1;o;1;d;1;0l;0;0o;2;0a;1;0f;0;1t;0;1l;0;1o;0;1a;0
Chronicle|0;P;c;1;o;1;f;0;0t;1;0l;4;0o;2;0a;1;0f;0;1b;0
Ethan|0;P;o;1;0t;1;0l;2;0a;1;0f;0;1b;0
rhyme|0;P;c;4;h;0;d;1;z;1;f;0;0l;5;0o;2;0a;1;0f;0;1t;3;1o;3;1a;1;1m;0;1f;0
s0m|0;P;c;1;h;0;0l;4;0a;1;0f;0;1b;0
Xeppaa|0;P;h;0;f;0;0l;4;0o;2;0a;1;0f;0;1b;0
SicK|0;P;c;1;o;1;f;0;0l;3;0o;5;0a;1;0f;0;1t;0;1a;0.379
dapr|0;P;c;1;o;1;f;0;0l;3;0o;5;0a;1;0f;0;1b;0
stax|0;P;c;4;h;0;f;0;s;0;0l;4;0o;2;0a;1;0f;0;1b;0
Zyppan|0;P;h;0;f;0;0l;4;0o;2;0a;1;0f;0;1b;0
Victor|0;P;h;0;f;0;0l;4;0a;1;0f;0;1b;0
Zellsis|0;P;c;4;h;0;f;0;0l;4;0o;2;0a;1;0f;0;1b;0
FNS|0;P;c;1;o;1;0l;3;0o;5;0a;1;0f;0;1b;0
crashies|0;P;c;1;h;0;f;0;0l;4;0o;2;0a;1;0f;0;1b;0
neT|0;P;c;1;h;0;m;1;0l;4;0o;2;0a;1;0f;0;1t;6;1l;0;1o;3;1a;0;1m;0;1f;0
Mazino|0;P;c;1;h;0;0l;4;0o;2;0a;1;0f;0;1b;0
Hiko|0;P;c;1;h;0;d;1;z;1;f;0;0t;1;0l;2;0a;1;0f;0;1l;5;1o;4;1a;1;1m;0;1f;0`,
};
for (const g in PRO) PRO[g] = PRO[g].split('\n').map(l => { const i = l.indexOf('|'); return { n: l.slice(0, i), c: l.slice(i + 1) }; });

const Mira = (() => {
  // ---------- CS2 ----------
  const AB = 'ABCDEFGHJKLMNOPQRSTUVWXYZabcdefhijkmnopqrstuvwxyz23456789', rnd = v => Math.sign(v) * Math.floor(Math.abs(v) + .5), lim = (v, a, b) => Math.min(b, Math.max(a, v));
  function decCs(code) { // "CS" + 44 letras = número de 32 bytes em base 57, com o dígito menor na frente
    if (!/^CS[A-Za-z2-9]{44}$/.test(code)) return null; let v = 0n; for (let i = 45; i > 1; i--) { const d = AB.indexOf(code[i]); if (d < 0) return null; v = v * 57n + BigInt(d); }
    if (v >> 256n) return null; const b = new Array(32); for (let i = 31; i >= 0; i--) { b[i] = Number(v & 255n); v >>= 8n; }
    const h = b[2] | b[3] << 8; if (b[1] !== 1 || !h || b.slice(1).reduce((s, x) => s + x & 255, 0) !== b[0]) return null;
    const p = (b[18] | b[19] << 8 | b[20] << 16 | b[21] << 24) >>> 0;
    return { h: Math.max(240, h), style: Math.min(9, b[4] & 31), dot: !!(b[4] & 64), t: !!(b[4] & 128), out: Math.min(2, b[13] >> 6), gap: lim((b[14] | b[15] << 8) << 16 >> 16, -3840, 3840), th: Math.min(32, b[13] & 63), len: b[16], col: b.slice(5, 9), oc: b.slice(9, 13), split: Math.min(100, p >>> 21 & 127) / 100 };
  }
  function fit(c, H) { // o jogo mantém a mira do mesmo tamanho em relação à altura da tela
    const k = Math.fround(H / c.h), s = v => v > 0 ? Math.max(1, rnd(v * k)) : v, g = rnd(k * c.gap); return { ...c, h: H, gap: c.gap > 0 ? Math.max(1, g) : c.gap < 0 ? Math.min(-1, g) : 0, th: s(c.th), len: s(c.len) };
  }
  // camadas: { col, a, l: [formas] }. Forma: ['r', x, y, larg, alt] ou ['a', x, y, raio, larg, graus]. O centro da tela é 0,0.
  function drawCs(src, H = 1080) {
    const c = fit(src, H), th = c.th, S = []; const half = n => { const b = Math.trunc((n + 1) / 2); return [b, n - b, b === n - b]; }, rect = (a, b, x, y) => { if (x > a && y > b) S.push(['r', a, b, x - a, y - b]); };
    const dot = () => { if (th > 0) { const [b, a] = half(th); rect(-b, -b, a, a); } };
    const cross = gap => { if (c.len <= 0 || th <= 0) return; const o = Math.max(0, gap), [b, a, ev] = half(th), s = ev ? 0 : -1, L = c.len; rect(-o - L, -b, -o, a); rect(o + s, -b, o + s + L, a); if (!c.t) rect(-b, -o - L, a, -o); rect(-b, o + s, a, o + s + L); };
    const ring = r => { if (r < 0 || th <= 0) return; const f = half(th)[2] ? 0 : .5; S.push(['a', -f, -f, r + th, Math.max(1, th - 1), 360]); };
    if (c.dot) dot(); const rest = c.dot ? th : 0;
    if (c.style === 0) cross(rest); else if (c.style === 1) ring(rest); else if (c.style === 3) ring(Math.max(1, c.gap)); else if (c.style === 6) { if (!c.dot) dot(); } else if (c.style === 8) {
      const o = Math.max(0, c.gap), s = c.dot && !half(th)[2] ? -1 : 0, x0 = -o - th + s, x1 = o; rect(x0, x0, x1, x0 + th); rect(x0, x1, x1, x1 + th); rect(x0, x0, x0 + th, x1 + th); rect(x1, x0, x1 + th, x1 + th);
    } else if (c.style === 9) { const f = half(th)[2] ? 0 : .5; S.push(['a', -f, -f, Math.max(1, c.gap) + th, th, lim(c.split, 0, 1) * 90]); } else cross(c.gap);
    const ex = c.out === 1 ? 2 : c.out === 2 ? 1 : 0, O = S.map(s => s[0] === 'r' ? ['r', s[1] - 1, s[2] - 1, s[3] + ex, s[4] + ex] : ['a', s[1] - (c.out === 2 ? .5 : 0), s[2] - (c.out === 2 ? .5 : 0), s[3] + ex / 2, s[4] + ex, s[5]]);
    return [...(ex && c.oc[3] ? [{ col: c.oc.slice(0, 3), a: c.oc[3] / 255, l: O }] : []), { col: c.col.slice(0, 3), a: c.col[3] / 255, l: S }];
  }
  // ---------- VALORANT ----------
  const VC = ['ffffff', '00ff00', '7fff00', 'dfff00', 'ffff00', '00ffff', 'ff00ff', 'ff0000'], hex = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  const DEF = { c: 0, u: 'FFFFFFFF', h: 1, t: 1, o: .5, d: 0, z: 2, a: 1, m: 0, '0b': 1, '0t': 2, '0l': 6, '0v': 6, '0g': 0, '0o': 3, '0a': .8, '0f': 1, '1b': 1, '1t': 2, '1l': 2, '1v': 2, '1g': 0, '1o': 10, '1a': .35, '1f': 1 };
  function decVal(code) { // "0;chave;valor;P;chave;valor...": P = mira principal, A = mirando, S = sniper. O que falta vale o padrão do jogo
    if (!/^0(;[A-Za-z0-9.]+)*$/.test(code)) return null; const p = code.split(';').slice(1), r = { ...DEF }; let s = '0';
    for (let i = 0; i < p.length; i++) { if (/^[PAS]$/.test(p[i])) { s = p[i]; continue; } if (i + 1 >= p.length) return null; const k = p[i], v = p[++i]; if (s === 'P' && k in DEF) { r[k] = k === 'u' ? v : +v; if (k !== 'u' && !Number.isFinite(r[k])) return null; } }
    return { ...r, col: +r.c === 8 ? hex(/^[0-9a-f]{6}/i.test(r.u) ? r.u : 'ffffff') : hex(VC[r.c] || VC[0]) };
  }
  function drawVal(c) { // na ordem do jogo: linhas de dentro, ponto e linhas de fora, cada parte com o próprio contorno
    const R = [], put = (x, y, w, h, a) => { if (w <= 0 || h <= 0) return; R.push({ col: c.col, a, l: [['r', x, y, w, h]] }); const t = c.t; if (c.h && t && c.o) R.push({ col: [0, 0, 0], a: c.o, l: [['r', x - t, y - t, w + 2 * t, t], ['r', x - t, y + h, w + 2 * t, t], ['r', x - t, y, t, h], ['r', x + w, y, t, h]] }); };
    const arms = i => { if (!c[i + 'b']) return; const t = c[i + 't'], L = c[i + 'l'], V = c[i + 'g'] ? c[i + 'v'] : L, a = c[i + 'a'], o = c[i + 'o'] + (c[i + 'f'] && !c.m ? 4 : 0), b = -Math.ceil(t / 2), e = t % 2; put(o, b, L, t, a); put(-o - L - e, b, L, t, a); put(b, o, t, V, a); put(b, -o - V - e, t, V, a); };
    arms('0'); if (c.d) { const b = -Math.ceil(c.z / 2); put(b, b, c.z, c.z, c.a); } arms('1'); return R.filter(l => l.a > 0);
  }
  // ---------- desenho ----------
  const dec = (g, code) => g === 'val' ? decVal(code) : decCs(code), layers = (g, code) => { const c = dec(g, code); return c ? (g === 'val' ? drawVal(c) : drawCs(c)) : null; };
  const reach = ls => Math.max(1, ...ls.flatMap(l => l.l.map(s => s[0] === 'r' ? Math.max(-s[1], -s[2], s[1] + s[3], s[2] + s[4]) : s[3] + 1))); // do centro até a ponta mais longe
  const arc = ([, x, y, R, w, deg]) => { const r = R - w / 2; if (r <= 0 || deg <= 0) return ''; if (deg >= 360) return `<circle cx="${x}" cy="${y}" r="${r}" stroke-width="${w}"/>`; return [45, 135, 225, 315].map(m => { const p = d => { const t = (d - 90) * Math.PI / 180; return `${(x + r * Math.cos(t)).toFixed(3)} ${(y + r * Math.sin(t)).toFixed(3)}`; }; return `<path d="M${p(m - deg / 2)}A${r} ${r} 0 0 1 ${p(m + deg / 2)}" stroke-width="${w}"/>`; }).join(''); };
  // win = pixels do jogo que cabem no quadro (par); z = quantos pixels da tela para cada pixel do jogo
  function svg(g, code, win, z) {
    const ls = layers(g, code); if (!ls) return ''; const col = l => `rgb(${l.col.join(' ')})`;
    return `<svg class="mxs" width="${win * z}" height="${win * z}" viewBox="${-win / 2} ${-win / 2} ${win} ${win}" aria-hidden="true">${ls.map(l => `<g fill="${col(l)}" stroke="none" opacity="${+l.a.toFixed(3)}" shape-rendering="crispEdges">${l.l.filter(s => s[0] === 'r').map(s => `<rect x="${s[1]}" y="${s[2]}" width="${s[3]}" height="${s[4]}"/>`).join('')}</g>${l.l.some(s => s[0] === 'a') ? `<g fill="none" stroke="${col(l)}" opacity="${+l.a.toFixed(3)}">${l.l.filter(s => s[0] === 'a').map(arc).join('')}</g>` : ''}`).join('')}</svg>`;
  }
  return { dec, fit, layers, reach, svg };
})();
if (typeof module !== 'undefined') module.exports = { PRO, Mira };
