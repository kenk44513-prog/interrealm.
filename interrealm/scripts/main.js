// ============================================
// INTERREALM - ТОРГОВЛЯ, ДИПЛОМАТИЯ, ВОЙНА
// ============================================
// Версия: 3.0 (БЕЗ СИРЕНЫ)
// Автор: kenk312
// ============================================

// ============================================
// 1. БАЗОВЫЕ ДАННЫЕ
// ============================================

const ALL_ITEMS = [
    { item: Items.copper, name: "Медь" },
    { item: Items.lead, name: "Свинец" },
    { item: Items.coal, name: "Уголь" },
    { item: Items.sand, name: "Песок" },
    { item: Items.scrap, name: "Металлолом" },
    { item: Items.titanium, name: "Титан" },
    { item: Items.thorium, name: "Торий" },
    { item: Items.beryllium, name: "Бериллий" },
    { item: Items.tungsten, name: "Вольфрам" },
    { item: Items.graphite, name: "Графит" },
    { item: Items.silicon, name: "Кремний" },
    { item: Items.metaglass, name: "Метастекло" },
    { item: Items.pyratite, name: "Пиротит" },
    { item: Items.blastCompound, name: "Взрывчатая смесь" },
    { item: Items.plastanium, name: "Пластан" },
    { item: Items.phaseFabric, name: "Фазовая ткань" },
    { item: Items.surgeAlloy, name: "Кинетический сплав" },
    { item: Items.oxide, name: "Оксид" },
    { item: Items.carbide, name: "Карбид" }
];

const ALL_TEAMS = [
    { team: Team.sharded, name: "Расколотые", emoji: "🟡", key: "расколотые" },
    { team: Team.crux, name: "Агрессоры", emoji: "🔴", key: "агрессоры" },
    { team: Team.malis, name: "Малис", emoji: "🟣", key: "малис" },
    { team: Team.blue, name: "Синие", emoji: "🔵", key: "синие" },
    { team: Team.green, name: "Зеленые", emoji: "🟢", key: "зеленые" }
];

// ============================================
// 2. ГЛОБАЛЬНОЕ ХРАНИЛИЩЕ
// ============================================

function loadData() {
    try {
        let data = Vars.state.rules.tags.get("interrealm_data");
        if (data) return JSON.parse(data);
    } catch (e) { }
    return { alliances: {}, invites: {} };
}

function saveData(data) {
    try {
        Vars.state.rules.tags.put("interrealm_data", JSON.stringify(data));
    } catch (e) { }
}

let diplomacyData = loadData();
let alliances = diplomacyData.alliances || {};
let invites = diplomacyData.invites || {};

function saveDiplomacy() {
    diplomacyData.alliances = alliances;
    diplomacyData.invites = invites;
    saveData(diplomacyData);
}

function initTeams() {
    for (var i = 0; i < ALL_TEAMS.length; i++) {
        var team = ALL_TEAMS[i];
        var teamKey = team.key;
        if (!alliances[teamKey]) alliances[teamKey] = [];
        if (!invites[teamKey]) invites[teamKey] = [];
    }
    saveDiplomacy();
}
initTeams();

// ============================================
// 3. РАБОТА С КОМАНДАМИ
// ============================================

function getTeamKey(teamObj) {
    if (teamObj === Team.sharded) return "расколотые";
    if (teamObj === Team.crux) return "агрессоры";
    if (teamObj === Team.malis) return "малис";
    if (teamObj === Team.blue) return "синие";
    if (teamObj === Team.green) return "зеленые";
    return "неизвестно";
}

function getTeamInfo(key) {
    for (var i = 0; i < ALL_TEAMS.length; i++) {
        if (ALL_TEAMS[i].key === key) return ALL_TEAMS[i];
    }
    return { name: "Неизвестно", emoji: "⚪", key: "неизвестно", team: Team.derelict };
}

function areAllies(key1, key2) {
    if (key1 === key2) return true;
    if (alliances[key1]) {
        for (var i = 0; i < alliances[key1].length; i++) {
            if (alliances[key1][i] === key2) return true;
        }
    }
    return false;
}

function isOwner(tile, player) {
    try {
        return tile.team() === player.team();
    } catch (e) {
        return false;
    }
}

// ============================================
// 4. ДИПЛОМАТИЧЕСКИЕ ФУНКЦИИ
// ============================================

let inviteCount = {};
let lastInviteReset = 0;
let timer = 0;
const MAX_INVITES = 10;

function resetInviteCounters() {
    if (timer - lastInviteReset > 18000) {
        inviteCount = {};
        lastInviteReset = timer;
    }
}

function sendAllianceInvite(senderTeamKey, targetTeamName) {
    resetInviteCounters();

    var targetKey = targetTeamName.toLowerCase();
    var senderInfo = getTeamInfo(senderTeamKey);
    var targetInfo = getTeamInfo(targetKey);

    if (!inviteCount[senderTeamKey]) inviteCount[senderTeamKey] = 0;
    inviteCount[senderTeamKey]++;

    if (inviteCount[senderTeamKey] > MAX_INVITES) {
        return { success: false, message: "❌ Слишком много приглашений (лимит 10/5мин)" };
    }

    if (invites[targetKey] && invites[targetKey].length > 5) {
        return { success: false, message: "❌ Этой команде уже отправлено много приглашений" };
    }

    if (alliances[senderTeamKey]) {
        for (var i = 0; i < alliances[senderTeamKey].length; i++) {
            if (alliances[senderTeamKey][i] === targetKey) {
                return { success: false, message: "🤝 Вы уже в союзе!" };
            }
        }
    }

    if (invites[targetKey]) {
        for (var i = 0; i < invites[targetKey].length; i++) {
            if (invites[targetKey][i] === senderTeamKey) {
                return { success: false, message: "📨 Уже отправлено!" };
            }
        }
    }

    if (!invites[targetKey]) invites[targetKey] = [];
    invites[targetKey].push(senderTeamKey);
    saveDiplomacy();

    Call.sendMessage("📨 " + senderInfo.emoji + " " + senderInfo.name + " отправили приглашение в союз команде " + targetInfo.emoji + " " + targetInfo.name + "!");
    return { success: true, message: "✅ Приглашение отправлено!" };
}

function acceptAllianceInvite(receiverTeamKey, senderKey) {
    var receiverInfo = getTeamInfo(receiverTeamKey);
    var senderInfo = getTeamInfo(senderKey);

    if (!invites[receiverTeamKey]) {
        return { success: false, message: "❌ Приглашение не найдено!" };
    }

    var found = false;
    for (var i = 0; i < invites[receiverTeamKey].length; i++) {
        if (invites[receiverTeamKey][i] === senderKey) {
            found = true;
            invites[receiverTeamKey].splice(i, 1);
            break;
        }
    }

    if (!found) {
        return { success: false, message: "❌ Приглашение не найдено!" };
    }

    if (!alliances[receiverTeamKey]) alliances[receiverTeamKey] = [];
    if (!alliances[senderKey]) alliances[senderKey] = [];

    alliances[receiverTeamKey].push(senderKey);
    alliances[senderKey].push(receiverTeamKey);
    saveDiplomacy();

    Call.sendMessage("🎉 " + receiverInfo.emoji + " " + receiverInfo.name + " приняли приглашение в союз от команды " + senderInfo.emoji + " " + senderInfo.name + "!");
    Call.sendMessage("🤝 Теперь они союзники и будут сражаться вместе!");

    return { success: true, message: "🎉 Союз заключён!" };
}

function declineAllianceInvite(receiverTeamKey, senderKey) {
    var receiverInfo = getTeamInfo(receiverTeamKey);
    var senderInfo = getTeamInfo(senderKey);

    if (invites[receiverTeamKey]) {
        for (var i = 0; i < invites[receiverTeamKey].length; i++) {
            if (invites[receiverTeamKey][i] === senderKey) {
                invites[receiverTeamKey].splice(i, 1);
                break;
            }
        }
    }

    saveDiplomacy();

    Call.sendMessage("❌ " + receiverInfo.emoji + " " + receiverInfo.name + " отклонили приглашение в союз от команды " + senderInfo.emoji + " " + senderInfo.name + "!");

    return { success: true, message: "❌ Приглашение отклонено" };
}

function breakAlliance(team1Key, team2Key) {
    var team1Info = getTeamInfo(team1Key);
    var team2Info = getTeamInfo(team2Key);

    if (alliances[team1Key]) {
        for (var i = 0; i < alliances[team1Key].length; i++) {
            if (alliances[team1Key][i] === team2Key) {
                alliances[team1Key].splice(i, 1);
                break;
            }
        }
    }

    if (alliances[team2Key]) {
        for (var i = 0; i < alliances[team2Key].length; i++) {
            if (alliances[team2Key][i] === team1Key) {
                alliances[team2Key].splice(i, 1);
                break;
            }
        }
    }

    saveDiplomacy();

    Call.sendMessage("💔 " + team1Info.emoji + " " + team1Info.name + " разорвали союз с командой " + team2Info.emoji + " " + team2Info.name + "!");
    Call.sendMessage("⚔️ Отныне они враги!");

    return { success: true, message: "💔 Союз расторгнут" };
}

function getAlliesList(teamKey) {
    return alliances[teamKey] || [];
}

function getInvitesList(teamKey) {
    return invites[teamKey] || [];
}

// ============================================
// 5. СИСТЕМА ВОЙНЫ
// ============================================

let warCount = {};
let warTargetCount = {};
let lastWarReset = 0;
const MAX_WARS = 3;
const MAX_WARS_PER_TARGET = 1;
const WAR_COOLDOWN = 6000;

function declareWar(declarerKey, targetKey) {
    var currentTime = timer;

    if (currentTime - lastWarReset > WAR_COOLDOWN) {
        warCount = {};
        warTargetCount = {};
        lastWarReset = currentTime;
    }

    var declarerInfo = getTeamInfo(declarerKey);
    var targetInfo = getTeamInfo(targetKey);

    if (!warCount[declarerKey]) warCount[declarerKey] = 0;
    warCount[declarerKey]++;

    if (warCount[declarerKey] > MAX_WARS) {
        return { success: false, message: "❌ Слишком много объявлений войны (лимит 3/10мин)" };
    }

    var targetPair = declarerKey + "_" + targetKey;
    if (!warTargetCount[targetPair]) warTargetCount[targetPair] = 0;
    warTargetCount[targetPair]++;

    if (warTargetCount[targetPair] > MAX_WARS_PER_TARGET) {
        return { success: false, message: "❌ Нельзя объявить войну этой команде повторно (1 раз в 10 мин)" };
    }

    if (declarerKey === targetKey) {
        return { success: false, message: "❌ Нельзя объявить войну самому себе!" };
    }

    if (areAllies(declarerKey, targetKey)) {
        return { success: false, message: "❌ Нельзя объявить войну союзнику! Сначала расторгните союз." };
    }

    Call.sendMessage("⚔️⚔️⚔️ ВОЙНА ⚔️⚔️⚔️");
    Call.sendMessage("   " + declarerInfo.emoji + " " + declarerInfo.name + " ОБЪЯВЛЯЮТ ВОЙНУ команде " + targetInfo.emoji + " " + targetInfo.name + "!");
    Call.sendMessage("   Пусть победит сильнейший!");

    return { success: true, message: "⚔️ Война объявлена!" };
}

// ============================================
// 6. ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// ============================================

function hasEnoughPower(build) {
    if (!build) return false;
    if (!build.power) return false;
    if (!build.power.graph) return false;
    return build.power.status > 0.1;
}

function createSendEffect(tile, player) {
    var x = tile.x * 8, y = tile.y * 8;
    Fx.chainLightning.at(x, y, 0, player.team().color);
    Fx.smeltsmoke.at(x, y);
}

function createReceiveEffect(tile, senderTeam) {
    var x = tile.x * 8, y = tile.y * 8;
    Fx.itemTransfer.at(x, y, 0, senderTeam.color);
    Fx.healWave.at(x, y, 30, senderTeam.color);
}

function createErrorEffect(tile) {
    var x = tile.x * 8, y = tile.y * 8;
    Fx.smoke.at(x, y);
    Fx.smoke.at(x - 8, y - 8);
    Fx.smoke.at(x + 8, y + 8);
}

// ============================================
// 7. ЗАЩИТА ОТ СПАМА СООБЩЕНИЯМИ
// ============================================

let playerErrorTimers = {};
let playerLastAction = {};
const ERROR_COOLDOWN = 300;
const RESET_TIME = 300;

function showErrorToast(player, message) {
    if (!player) return;

    var playerId = player.id;
    var currentTime = timer;

    playerLastAction[playerId] = currentTime;

    if (!playerErrorTimers[playerId] || currentTime - playerErrorTimers[playerId] > ERROR_COOLDOWN) {
        playerErrorTimers[playerId] = currentTime;
        Vars.ui.hudfrag.showToast(message);
    }
}

function cleanupPlayerTimers() {
    var currentTime = timer;

    for (var playerId in playerErrorTimers) {
        if (playerLastAction[playerId] && currentTime - playerLastAction[playerId] > RESET_TIME) {
            delete playerErrorTimers[playerId];
            delete playerLastAction[playerId];
        }
    }
}

// ============================================
// 8. ТОРГОВЛЯ
// ============================================

function findReceiverTile(targetTeam) {
    var result = null;
    Vars.world.tiles.eachTile(function (tile) {
        if (tile.block() && tile.block().name === "interrealm-trade-receiver" && tile.team() === targetTeam) {
            result = tile;
        }
    });
    return result;
}

function getAllItemsFromBlock(build) {
    var items = [], total = 0;
    for (var i = 0; i < ALL_ITEMS.length; i++) {
        var itemData = ALL_ITEMS[i];
        var amount = build.items.get(itemData.item) || 0;
        if (amount > 0) {
            items.push({ item: itemData.item, amount: amount, name: itemData.name });
            total += amount;
        }
    }
    return { items: items, total: total };
}

function showTradeMenu(tile, player, blockItems) {
    if (!isOwner(tile, player)) return;

    var dialog = new BaseDialog("Кому отправить?");
    dialog.cont.add("📦 Ресурсов: " + blockItems.total).pad(10).row();

    for (var i = 0; i < ALL_TEAMS.length; i++) {
        var team = ALL_TEAMS[i];
        if (team.team === player.team()) continue;

        dialog.cont.button(team.emoji + " " + team.name, function (selectedTeam) {
            return function () {
                if (!isOwner(tile, player)) return;

                var target = findReceiverTile(selectedTeam.team);
                if (target && target.build) {
                    if (!hasEnoughPower(target.build)) {
                        Vars.ui.hudfrag.showToast("⚡ ЦЕЛИ НУЖНА ЭНЕРГИЯ!");
                        dialog.hide();
                        return;
                    }
                    createSendEffect(tile, player);
                    for (var j = 0; j < blockItems.items.length; j++) {
                        var r = blockItems.items[j];
                        tile.build.items.remove(r.item, r.amount);
                        target.build.items.add(r.item, r.amount);
                    }
                    createReceiveEffect(target, player.team());
                    Vars.ui.hudfrag.showToast("✅ Отправлено!");
                } else {
                    Vars.ui.hudfrag.showToast("❌ Нет блока у " + selectedTeam.name);
                }
                dialog.hide();
            };
        }(team)).size(250, 50).row();
    }

    dialog.cont.button("❌ Отмена", function () {
        dialog.hide();
    }).size(250, 50);

    dialog.show();
}

// ============================================
// 9. ФУНКЦИИ КОМАНДНОГО ЦЕНТРА
// ============================================

function showInviteOptions(tile, playerKey, inviterKey) {
    var inviterInfo = getTeamInfo(inviterKey);
    var dialog = new BaseDialog("📨 Приглашение");
    dialog.cont.add(inviterInfo.emoji + " " + inviterInfo.name + " хочет в союз").pad(10).row();
    dialog.cont.add("").row();

    dialog.cont.button("✅ Принять", function () {
        var result = acceptAllianceInvite(playerKey, inviterKey);
        Vars.ui.hudfrag.showToast(result.message);
        dialog.hide();
        showDiplomacyMainMenu(tile, playerKey);
    }).size(250, 50).row();

    dialog.cont.button("❌ Отклонить", function () {
        var result = declineAllianceInvite(playerKey, inviterKey);
        Vars.ui.hudfrag.showToast(result.message);
        dialog.hide();
        showDiplomacyMainMenu(tile, playerKey);
    }).size(250, 50).row();

    dialog.cont.button("◀️ Назад", function () {
        dialog.hide();
        showDiplomacyMainMenu(tile, playerKey);
    }).size(250, 50);

    dialog.show();
}

function showAllianceOptions(tile, playerKey, allyKey) {
    var allyInfo = getTeamInfo(allyKey);
    var dialog = new BaseDialog("🤝 Союз");
    dialog.cont.add("Вы в союзе с " + allyInfo.emoji + " " + allyInfo.name).pad(10).row();
    dialog.cont.add("").row();

    dialog.cont.button("💔 Расторгнуть", function () {
        var result = breakAlliance(playerKey, allyKey);
        Vars.ui.hudfrag.showToast(result.message);
        dialog.hide();
        showDiplomacyMainMenu(tile, playerKey);
    }).size(250, 50).row();

    dialog.cont.button("◀️ Назад", function () {
        dialog.hide();
        showDiplomacyMainMenu(tile, playerKey);
    }).size(250, 50);

    dialog.show();
}

function showSendInviteMenu(tile, playerKey) {
    var allies = getAlliesList(playerKey);
    var dialog = new BaseDialog("📤 Кому отправить?");
    dialog.cont.add("Выберите команду:").pad(10).row();

    for (var i = 0; i < ALL_TEAMS.length; i++) {
        var team = ALL_TEAMS[i];
        if (team.key === playerKey) continue;

        var isAlly = false;
        for (var j = 0; j < allies.length; j++) {
            if (allies[j] === team.key) {
                isAlly = true;
                break;
            }
        }
        if (isAlly) continue;

        dialog.cont.button(team.emoji + " " + team.name, function (selectedTeam) {
            return function () {
                var result = sendAllianceInvite(playerKey, selectedTeam.name);
                Vars.ui.hudfrag.showToast(result.message);
                dialog.hide();
                showDiplomacyMainMenu(tile, playerKey);
            };
        }(team)).size(250, 50).row();
    }

    dialog.cont.button("❌ Назад", function () {
        dialog.hide();
        showDiplomacyMainMenu(tile, playerKey);
    }).size(250, 50);

    dialog.show();
}

function showDeclareWarMenu(tile, playerKey) {
    var allies = getAlliesList(playerKey);
    var dialog = new BaseDialog("⚔️ Кому объявить войну?");
    dialog.cont.add("Выберите цель:").pad(10).row();
    dialog.cont.add("").row();

    var hasTargets = false;

    for (var i = 0; i < ALL_TEAMS.length; i++) {
        var team = ALL_TEAMS[i];
        if (team.key === playerKey) continue;

        var isAlly = false;
        for (var j = 0; j < allies.length; j++) {
            if (allies[j] === team.key) {
                isAlly = true;
                break;
            }
        }
        if (isAlly) continue;

        hasTargets = true;

        dialog.cont.button(team.emoji + " " + team.name, function (selectedTeam) {
            return function () {
                var result = declareWar(playerKey, selectedTeam.key);
                Vars.ui.hudfrag.showToast(result.message);
                dialog.hide();
                showDiplomacyMainMenu(tile, playerKey);
            };
        }(team)).size(250, 50).row();
    }

    if (!hasTargets) {
        dialog.cont.add("   Нет доступных целей для войны").pad(5).row();
        dialog.cont.add("   (все остальные команды уже в союзе)").pad(5).row();
        dialog.cont.add("").row();
    }

    dialog.cont.button("❌ Назад", function () {
        dialog.hide();
        showDiplomacyMainMenu(tile, playerKey);
    }).size(250, 50);

    dialog.show();
}

function showGlobalAlliances(tile, playerKey) {
    var dialog = new BaseDialog("🌍 Глобальная карта союзов");
    dialog.cont.add("Все действующие союзы на карте:").pad(10).row();
    dialog.cont.add("").row();

    var hasAnyAlliances = false;

    for (var i = 0; i < ALL_TEAMS.length; i++) {
        var team1 = ALL_TEAMS[i];
        var team1Key = team1.key;
        var team1Allies = alliances[team1Key] || [];

        if (team1Allies.length > 0) {
            hasAnyAlliances = true;
            dialog.cont.add(team1.emoji + " " + team1.name + " в союзе с:").pad(5).row();

            for (var j = 0; j < team1Allies.length; j++) {
                var allyKey = team1Allies[j];
                var allyInfo = getTeamInfo(allyKey);
                if (allyInfo) {
                    dialog.cont.add("   ➤ " + allyInfo.emoji + " " + allyInfo.name).pad(3).row();
                }
            }
            dialog.cont.add("").row();
        }
    }

    if (!hasAnyAlliances) {
        dialog.cont.add("   На карте нет активных союзов").pad(5).row();
    }

    dialog.cont.button("❌ Закрыть", function () {
        dialog.hide();
    }).size(250, 50).row();

    dialog.show();
}

function showDiplomacyMainMenu(tile, playerKey) {
    var playerInfo = getTeamInfo(playerKey);
    var allies = getAlliesList(playerKey);
    var invitesList = getInvitesList(playerKey);

    var dialog = new BaseDialog("🏛️ Командный центр");
    dialog.cont.add("Ваша фракция: " + playerInfo.emoji + " " + playerInfo.name).pad(10).row();
    dialog.cont.add("").row();

    dialog.cont.add("🤝 ТЕКУЩИЕ СОЮЗНИКИ:").pad(5).row();
    if (allies.length === 0) {
        dialog.cont.add("   Нет союзников").pad(5).row();
    } else {
        for (var i = 0; i < allies.length; i++) {
            var allyKey = allies[i];
            var allyInfo = getTeamInfo(allyKey);
            (function (selectedAllyKey, selectedAllyInfo) {
                dialog.cont.button("   " + selectedAllyInfo.emoji + " " + selectedAllyInfo.name, function () {
                    showAllianceOptions(tile, playerKey, selectedAllyKey);
                }).size(300, 40).row();
            })(allyKey, allyInfo);
        }
    }
    dialog.cont.add("").row();

    dialog.cont.add("📨 ВХОДЯЩИЕ ПРИГЛАШЕНИЯ:").pad(5).row();
    if (invitesList.length === 0) {
        dialog.cont.add("   Нет новых приглашений").pad(5).row();
    } else {
        for (var i = 0; i < invitesList.length; i++) {
            var inviterKey = invitesList[i];
            var inviterInfo = getTeamInfo(inviterKey);
            (function (selectedInviterKey, selectedInviterInfo) {
                dialog.cont.button("   " + selectedInviterInfo.emoji + " " + selectedInviterInfo.name + " хочет в союз", function () {
                    showInviteOptions(tile, playerKey, selectedInviterKey);
                }).size(350, 40).row();
            })(inviterKey, inviterInfo);
        }
    }
    dialog.cont.add("").row();

    dialog.cont.button("📤 Отправить приглашение", function () {
        showSendInviteMenu(tile, playerKey);
        dialog.hide();
    }).size(250, 50).row();

    dialog.cont.button("🌍 Карта союзов", function () {
        showGlobalAlliances(tile, playerKey);
    }).size(250, 50).row();

    dialog.cont.button("⚔️ Объявить войну", function () {
        showDeclareWarMenu(tile, playerKey);
        dialog.hide();
    }).size(250, 50).row();

    dialog.cont.button("❌ Закрыть", function () {
        dialog.hide();
    }).size(250, 50);

    dialog.show();
}

// ============================================
// 10. ГЛАВНЫЙ ЦИКЛ (БЕЗ СИРЕНЫ)
// ============================================

Events.run(Trigger.update, function () {
    timer++;

    if (timer % 300 === 0) {
        cleanupPlayerTimers();
    }
});

// ============================================
// 11. ОБРАБОТЧИК НАЖАТИЙ
// ============================================

Events.on(TapEvent, function (event) {
    var tile = event.tile;
    var block = tile.block();
    var player = event.player;

    if (!player) return;

    var playerKey = getTeamKey(player.team());

    if (block.name === "interrealm-trade-sender") {
        if (!isOwner(tile, player)) {
            showErrorToast(player, "❌ Не твой блок!");
            createErrorEffect(tile);
            return;
        }
        if (!tile.build || !tile.build.items) {
            showErrorToast(player, "⏳ Блок загружается...");
            return;
        }
        if (!hasEnoughPower(tile.build)) {
            showErrorToast(player, "⚡ НЕТ ЭНЕРГИИ!");
            createErrorEffect(tile);
            return;
        }
        var items = getAllItemsFromBlock(tile.build);
        if (items.total === 0) {
            showErrorToast(player, "❌ Нет ресурсов");
            createErrorEffect(tile);
            return;
        }
        showTradeMenu(tile, player, items);
    }
    else if (block.name === "interrealm-trade-receiver") {
        if (!isOwner(tile, player)) {
            showErrorToast(player, "❌ Не твой блок!");
            createErrorEffect(tile);
            return;
        }
        if (!tile.build || !tile.build.items) {
            showErrorToast(player, "⏳ Блок загружается...");
            return;
        }
        if (!hasEnoughPower(tile.build)) {
            showErrorToast(player, "⚡ НЕТ ЭНЕРГИИ!");
            createErrorEffect(tile);
            return;
        }
        var items = getAllItemsFromBlock(tile.build);
        showErrorToast(player, "📦 В блоке: " + items.total);
    }
    else if (block.name === "interrealm-command-center") {
        if (!isOwner(tile, player)) {
            showErrorToast(player, "❌ Не твой центр!");
            createErrorEffect(tile);
            return;
        }
        if (!tile.build) {
            showErrorToast(player, "⏳ Загрузка...");
            return;
        }
        if (!hasEnoughPower(tile.build)) {
            showErrorToast(player, "⚡ НЕТ ЭНЕРГИИ!");
            createErrorEffect(tile);
            return;
        }
        diplomacyData = loadData();
        alliances = diplomacyData.alliances || {};
        invites = diplomacyData.invites || {};
        showDiplomacyMainMenu(tile, playerKey);
    }
});