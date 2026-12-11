-- valora_web: tells the Valora City website that the server is online,
-- how many players are in, and adds playtime for the leaderboard.
-- Put these two lines in server.cfg (before `ensure valora_web`):
--   set valora_api "https://valora-api.nodedevelopmentfivem.workers.dev"
--   set valora_key "THE SAME SERVER_KEY YOU PUT IN GITHUB SECRETS"

local API = GetConvar('valora_api', '')
local KEY = GetConvar('valora_key', '')
local INTERVAL = 60 * 1000 -- once a minute

local ESX = nil
CreateThread(function()
    if GetResourceState('es_extended') == 'started' then
        local ok, obj = pcall(function() return exports['es_extended']:getSharedObject() end)
        if ok then ESX = obj end
    end
end)

local function license(src)
    for _, id in ipairs(GetPlayerIdentifiers(src)) do
        if id:sub(1, 8) == 'license:' then return id end
    end
    return nil
end

local function playerInfo(src)
    local name, job = GetPlayerName(src) or 'Unknown', ''
    if ESX then
        local xPlayer = ESX.GetPlayerFromId(tonumber(src))
        if xPlayer then
            local ok, charName = pcall(function() return xPlayer.getName() end)
            if ok and charName and charName ~= '' then name = charName end
            if xPlayer.job and xPlayer.job.label then job = xPlayer.job.label end
        end
    end
    return name, job
end

local function heartbeat()
    if API == '' or KEY == '' then
        print('^3[valora_web] Set valora_api and valora_key in server.cfg to connect the website.^0')
        return
    end
    local online = {}
    for _, src in ipairs(GetPlayers()) do
        local lic = license(src)
        if lic then
            local name, job = playerInfo(src)
            online[#online + 1] = { license = lic, name = name, job = job }
        end
    end
    local body = json.encode({ players = #GetPlayers(), max = GetConvarInt('sv_maxclients', 64), online = online })
    PerformHttpRequest(API .. '/api/server/heartbeat', function(code, _, _)
        if code ~= 200 then print(('^1[valora_web] Website heartbeat failed (HTTP %s). Check valora_api and valora_key.^0'):format(tostring(code))) end
    end, 'POST', body, { ['Content-Type'] = 'application/json', ['Authorization'] = 'Bearer ' .. KEY })
end

CreateThread(function()
    Wait(5000)
    while true do
        heartbeat()
        Wait(INTERVAL)
    end
end)
