import type { RoomView } from "@/lib/types";
import { displayName, type Room } from "@/server/engine";
import { hatRoundCopy } from "@/server/hat";

type Cue = RoomView["cue"];

export function cueOf(room: Room, youId: string | null, isHost: boolean): Cue {
  const round = room.round;
  const you = youId && !isHost ? youId : null;
  if (!round) {
    const screen = room.game === "draw" || room.game === "five-second";
    return {
      kicker: "Преди старта",
      title: "Съберете хората",
      room: screen
        ? "Този екран стои където всички гледат. Другите влизат с кода от телефона."
        : "Няма нужда от телевизор. Кажете кода. Когато сте достатъчно, водещият телефон натиска „Започни“.",
      you: you ? "Чакаш старта. Името ти вече е в стаята." : null,
    };
  }

  if (round.game === "hat") return hatCue(room, round, you);

  if (round.game === "most-likely" && round.phase === "vote") {
    return {
      kicker: "Най-вероятно",
      title: "Посочете тайно",
      room: "На екрана има незавършено изречение. Всеки от телефона си посочва един човек, дори себе си. Никой не вижда чуждите гласове, докато и последният не е готов.",
      you: you ? "Посочи един човек. Можеш да смениш, докато другите мислят." : null,
    };
  }
  if (round.game === "most-likely") {
    return {
      kicker: "Резултат",
      title: "Ето за кого дойде",
      room: "Човекът с най-много гласове взима 1 точка. При равенство на върха всеки от тях взима точка.",
      you: you ? "Гледай подредбата. Следващият рунд пази точките." : null,
    };
  }

  if (round.game === "impostor" && round.phase === "roles") {
    const impostor = you !== null && round.impostorIds.includes(you);
    return {
      kicker: "Тайната карта",
      title: "Погледни само своя телефон",
      room: "Почти всички имат една и съща дума. Един човек няма дума: той е импосторът. Думата не се показва на общия екран.",
      you: you
        ? impostor
          ? "Ти си импосторът. Нямаш дума. Слушай другите и се преструвай."
          : "Запомни думата. Не я казвай. После ще дадеш една свързана дума."
        : null,
    };
  }
  if (round.game === "impostor" && round.phase === "clues") {
    const speaker = round.playerIds[round.turn];
    const name = speaker ? displayName(room, speaker) : "Някой";
    return {
      kicker: `Подсказка ${round.turn + 1} от ${round.playerIds.length}`,
      title: `Говори ${name}`,
      room: "Казва се една дума на глас, свързана с тайната, без обяснение и без да се каже самата дума. Импосторът се опитва да звучи като останалите.",
      you: you ? (you === speaker ? "Твой ред е. Кажи една дума на глас." : "Слушай. Не подсказвай и не поправяй.") : null,
    };
  }
  if (round.game === "impostor" && round.phase === "bridge") {
    return {
      kicker: "След редовете",
      title: "Време за разговор",
      room: "Всички казаха по една дума. Натиснете бутона, когато искате да говорите.",
      you: you ? "Бутонът е на всеки телефон." : null,
    };
  }
  if (round.game === "impostor" && round.phase === "discuss") {
    return {
      kicker: "Разговор",
      title: "Говорете",
      room: "Няма часовник. Питайте и блъфирайте. Никой не казва тайната дума. Когато решите, спрете разговора и пуснете следващия рунд.",
      you: you ? "Можеш пак да погледнеш своята дума, ако задържиш пръста." : null,
    };
  }
  if (round.game === "impostor" && round.phase === "vote") {
    return {
      kicker: "Кой се издаде",
      title: "Посочете заподозрения",
      room: "Всеки тайно посочва един друг човек. Импосторът е хванат само ако има строго най-много гласове. Иначе се измъква и взима 2 точки.",
      you: you ? "Посочи някой друг, не себе си." : null,
    };
  }
  if (round.game === "impostor") {
    return {
      kicker: "Край на думата",
      title: "Ето кой беше без дума",
      room: "Ако е хванат, точка за всеки, който го е посочил. Ако се е измъкнал, той взима 2 точки.",
      you: you ? "Сравни с това, което си мислел по време на подсказките." : null,
    };
  }

  if (round.game === "guess-who" && round.phase === "write") {
    return {
      kicker: "Пишете",
      title: "Един и същ въпрос",
      room: "Всеки пише кратък отговор на телефона. Отговорите остават скрити, докато и последният не е готов. После излизат един по един, без име.",
      you: you ? "Напиши нещо кратко и твое. До 80 знака." : null,
    };
  }
  if (round.game === "guess-who" && round.phase === "guess") {
    const author = round.order[round.cursor];
    return {
      kicker: `Отговор ${round.cursor + 1} от ${round.order.length}`,
      title: "Кой го е написал?",
      room: "Текстът е на всички. Посочвате автора тайно. Авторът не гласува и по-добре да не се издаде с лице.",
      you: you
        ? you === author
          ? "Това е твой отговор. Мълчи и чакай другите."
          : "Посочи кой мислиш, че го е написал."
        : null,
    };
  }
  if (round.game === "guess-who") {
    return {
      kicker: "Разкриване",
      title: "Ето автора",
      room: "Позналият взима 1 точка. Авторът взима 1 точка за всеки, който е сбъркал.",
      you: you ? "След това идва следващият отговор от същия въпрос." : null,
    };
  }

  if (round.game === "split" && round.phase === "vote") {
    return {
      kicker: "Дилема",
      title: "Избери страна",
      room: "Няма правилен отговор. Всеки тайно застава отляво или отдясно. Броят се крие, докато всички изберат, за да не се водите по тълпата.",
      you: you ? "Натисни едната страна. Можеш да я смениш." : null,
    };
  }
  if (round.game === "split") {
    return {
      kicker: "Разцепление",
      title: "Накъде отиде стаята",
      room: "По-голямата страна взима по 1 точка. При точно равенство никой не взима точка.",
      you: you ? "Виж с кого си се събрал." : null,
    };
  }

  if (round.game === "five-second" && round.phase === "perform") {
    const speaker = round.playerIds[round.turn];
    const name = speaker ? displayName(room, speaker) : "Някой";
    return {
      kicker: `Ред ${round.turn + 1} от ${round.playerIds.length}`,
      title: `${name} има 5 секунди`,
      room: "Казва на глас три различни неща от категорията, преди часовникът да спре. Не се пише на телефона. Ако третото нещо не се довърши, не минава.",
      you: you ? (you === speaker ? "Говори сега. Три неща, на глас." : "Слушай. После ще кажеш дали мина.") : null,
    };
  }
  if (round.game === "five-second" && round.phase === "judge") {
    const speaker = round.playerIds[round.turn];
    const name = speaker ? displayName(room, speaker) : "Говорилият";
    return {
      kicker: "Съд",
      title: `Мина ли ${name}?`,
      room: "Всички останали гласуват „да“ или „не“. Минава само ако „да“ е повече от „не“. Говорилият не гласува за себе си.",
      you: you ? (you === speaker ? "Чакай съда. Ти не гласуваш." : "Кажи дали трите неща минаха.") : null,
    };
  }
  if (round.game === "five-second") {
    return {
      kicker: "Резултат",
      title: "Съдът реши",
      room: "Ако е минало, говорилият взима 1 точка. После е ред на следващия, с нова категория.",
      you: you ? "Пригответе се за следващия." : null,
    };
  }

  if (round.game === "draw" && round.phase === "draw") {
    const drawer = round.order[round.cursor];
    const name = drawer ? displayName(room, drawer) : "Някой";
    return {
      kicker: "Рисунка",
      title: `${name} рисува`,
      room: "Думата е само на телефона на рисуващия. На общия екран се вижда рисунката. Без букви и без цифри. Другите пишат догадка. Първото точно съвпадение спира рунда.",
      you: you
        ? you === drawer
          ? "Рисувай думата. Не я казвай и не пиши букви."
          : "Какво е това? Напиши цялата дума, не част от нея."
        : null,
    };
  }
  if (round.game === "draw") {
    return {
      kicker: "Край на рисунката",
      title: "Ето думата",
      room: "Ако някой я е познал точно, той и рисуващият взимат по 1 точка. Ако времето е свършило, никой не взима точка.",
      you: you ? "Следващият рисува нова дума." : null,
    };
  }

  return wolfCue(room, round, you);
}

function hatCue(room: Room, round: Extract<NonNullable<Room["round"]>, { game: "hat" }>, you: string | null): Cue {
  if (round.phase === "teams") {
    return {
      kicker: "Отбори",
      title: "Кой с кого е?",
      room: "Разделете се на два отбора и им дайте имена. При шестима или повече може да има и трети. После всеки пише думите на своя телефон.",
      you: you ? "Влез в отбор. Името му може да се смени от някой вътре." : null,
    };
  }
  if (round.phase === "slips") {
    return {
      kicker: "Листчета",
      title: "Пуснете думите в шапката",
      room: "Всеки пише по пет думи или кратки фрази. Никой не ги вижда, докато не бъдат издърпани.",
      you: you ? "Напиши своите пет и ги пусни. Можеш да махнеш листче, докато шапката не се разбърка." : null,
    };
  }
  if (round.phase === "play") {
    const copy = hatRoundCopy(round);
    const actorId = round.actorId ?? round.order[round.cursor];
    const name = actorId ? displayName(room, actorId) : "Някой";
    return {
      kicker: copy.name,
      title: round.actorId ? `${name} обяснява` : `Ред е на ${name}`,
      room: "Думата е само на телефона на обясняващия. Отборът познава на глас. Пас връща листчето в шапката.",
      you: you && you === round.order[round.cursor] ? copy.rule : you ? "Слушай. Не надничай в чуждия телефон." : null,
    };
  }
  const winner = round.winnerId ? round.teams.find((team) => team.id === round.winnerId)?.name : null;
  return {
    kicker: "Край",
    title: winner ? `${winner} печели` : "Равенство",
    room: "Броят се познатите думи от трите кръга. При равенство има по един пантомимен ход от 30 секунди.",
    you: you ? "Може да започнете нова шапка от същата стая." : null,
  };
}

function wolfCue(room: Room, round: Extract<NonNullable<Room["round"]>, { game: "werewolf" }>, you: string | null): Cue {
  const role = you ? round.roles[you] : undefined;
  const alive = you ? round.alive.includes(you) : false;
  if (round.phase === "narrator") {
    return {
      kicker: "Разказвач",
      title: "Кой ще бъде разказвач?",
      room: "Един човек води играта и не получава роля. Домакинът го избира.",
      you: you ? "Изчакай да бъде избран разказвач." : null,
    };
  }
  if (round.phase === "roster") {
    return {
      kicker: "Роли",
      title: you === round.moderatorId ? "Разпределете ролите" : "Разказвачът избира ролите",
      room: "Основната игра е двама върколаци, един ясновидец, един доктор и селяни.",
      you: you === round.moderatorId ? "Броят на ролите трябва да съвпада с играчите." : you ? "Ролята ти още не е раздадена." : null,
    };
  }
  if (round.phase === "script") {
    return {
      kicker: "Село",
      title: you === round.moderatorId ? "Води нощта и деня" : "Слушай разказвача",
      room: "Телефонът на разказвача казва какво да се произнесе. Останалите пазят картата си скрита.",
      you: you === round.moderatorId ? round.note : you ? "Не показвай ролята си." : null,
    };
  }
  if (round.phase === "asleep") {
    return {
      kicker: "Нощ",
      title: "Затворете очи",
      room: "Телефоните водят нощта по ред: първо върколаците, после лечителят, накрая гадателят. Който не е събуден, не гледа чужд телефон.",
      you: you ? "Дръж телефона скрит, докато не те събудят." : null,
    };
  }
  if (round.phase === "wolves") {
    return {
      kicker: "Нощ · върколаци",
      title: alive && role === "werewolf" ? "Събудете се" : "Върколаците са будни",
      room: "Само върколаците виждат глутницата си. Трябва да посочат един и същ жив човек. Ако не се разберат, нощта чака.",
      you:
        you && alive && role === "werewolf"
          ? "Посочи жертва. Трябва да е същият човек, когото посочва и глутницата."
          : you
            ? "Ти спиш. Не поглеждай към чуждите телефони."
            : null,
    };
  }
  if (round.phase === "doctor") {
    return {
      kicker: "Нощ · лечител",
      title: alive && role === "doctor" ? "Събуди се" : "Лечителят е буден",
      room: "Лечителят посочва един жив човек, когото да опази тази нощ. Може да посочи и себе си. Ако уцели жертвата, тя оживява и сутринта никой не научава име.",
      you:
        you && alive && role === "doctor"
          ? "Посочи кого спасяваш. Може да си и ти."
          : you
            ? "Ти спиш. Лечителят избира тайно."
            : null,
    };
  }
  if (round.phase === "seer") {
    return {
      kicker: "Нощ · гадател",
      title: alive && role === "seer" ? "Събуди се" : "Гадателят е буден",
      room: "Гадателят посочва един човек и вижда само на своя телефон дали е върколак. Никой друг не вижда отговора.",
      you:
        you && alive && role === "seer"
          ? "Посочи кого проверяваш. Отговорът остава само при теб."
          : you
            ? "Ти спиш. Гадателят пази тайната за себе си."
            : null,
    };
  }
  if (round.phase === "dawn") {
    return {
      kicker: "Зора",
      title: round.savedTonight ? "Някой беше спасен" : round.nightVictim ? "Селото загуби някого" : "Нощта мина тихо",
      room: round.savedTonight
        ? "Лечителят е уцелил жертвата. Не се казва кого е спасил и каква му е картата. Никой не напуска селото."
        : round.nightVictim
          ? `${displayName(room, round.nightVictim)} излиза от селото и мълчи. Картата му остава тайна.`
          : "Тази нощ няма жертва.",
      you: you && !alive ? "Ти си извън селото. Мълчиш за картата си." : you ? "Отворете очи и чуйте какво се е случило." : null,
    };
  }
  if (round.phase === "intro") {
    const living = round.playerIds.filter((id) => round.alive.includes(id));
    const speaker = living[round.introTurn];
    const name = speaker ? displayName(room, speaker) : "Някой";
    return {
      kicker: "Първи ден",
      title: `${name} се представя`,
      room: "Всеки жив казва на глас измислена работа в селото. Не казва истинската карта. Така селото започва да говори, преди да обвинява.",
      you: you ? (you === speaker ? "Твой ред е. Измисли занятие. Не казвай картата си." : "Слушай. Още не се обвинява.") : null,
    };
  }
  if (round.phase === "discuss") {
    const accused = round.accusation;
    return {
      kicker: "Ден · 5 минути",
      title: accused ? `${displayName(room, accused.targetId)} е обвинен` : "Говорете",
      room: accused
        ? "Обвинението още няма втори човек. Някой друг трябва да натисне „Подкрепям“, за да има 30 секунди защита и вот."
        : "Говорите на глас кого подозирате. За да има съд, един обвинява от телефона и втори подкрепя същия човек. Ако петте минути свършат без изгонване, пада нощ.",
      you:
        you && alive
          ? accused
            ? accused.accuserId === you
              ? "Чакаш втори човек да подкрепи обвинението ти."
              : "Натисни „Подкрепям“, ако си съгласен, или обвини друг преди да има втори."
            : "Ако искаш съд, обвини някого от телефона. Сам вот няма."
          : you
            ? "Мълчиш. Мъртвите не обвиняват."
            : null,
    };
  }
  if (round.phase === "defense") {
    const name = round.accusation ? displayName(room, round.accusation.targetId) : "Обвиненият";
    return {
      kicker: "Защита · 30 секунди",
      title: `${name} говори`,
      room: "Само обвиненият говори. После всички живи гласуват „да“ или „не“. Изгонва се само ако „да“ е повече от половината живи.",
      you: you && round.accusation?.targetId === you ? "Защити се на глас. Имаш 30 секунди." : you ? "Слушай. Гласът идва веднага след това." : null,
    };
  }
  if (round.phase === "verdict") {
    const name = round.accusation ? displayName(room, round.accusation.targetId) : "обвинения";
    return {
      kicker: "Вот",
      title: `Изгонваме ли ${name}?`,
      room: "Всеки жив гласува. Мълчанието се брои като „не“. Трябва „да“ да са повече от половината живи, не само от гласувалите.",
      you: you && alive ? "Натисни „да“ или „не“." : you ? "Ти не гласуваш." : null,
    };
  }
  return {
    kicker: "Край на нощта",
    title: round.winner === "wolves" ? "Върколаците победиха" : "Селото победи",
    room:
      round.winner === "wolves"
        ? "Живите върколаци станаха колкото останалите или повече. Сега картите се обръщат."
        : "Всички върколаци са извън селото. Сега картите се обръщат.",
    you: you ? "Виж кой каква карта е държал." : null,
  };
}
