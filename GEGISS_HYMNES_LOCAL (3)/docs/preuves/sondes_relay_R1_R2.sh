#!/usr/bin/env bash
# Sondes de diagnostic R1/R2 (lecture/écriture sur la base de TEST uniquement). Ne modifie aucun code.
B=${B:-http://127.0.0.1:8099/api/relay.php}; A='Authorization: Bearer testtoken1234567890testtoken1234567890'; K=relaykeytest123456
p(){ curl -s -X POST -H "$A" -H 'Content-Type: application/json' "$B?a=$1" -d "$2"; echo; }
q(){ psql -d gegiss_t -Atc "$1"; }
rm -rf /tmp/gegiss_rl; q "delete from relay_items where id like 'sonde_%'" >/dev/null
echo "S1 dépôt sauvegarde église A (clé seule)";  p push '{"key":"'$K'","items":[{"k":"bk","id":"sonde_bk_a_0","u":100,"a":"eglisea","b":"","body":"{\"d\":\"CONTENU-A\"}"}]}'
echo "S2 lecture par un autre porteur de clé"; p pull '{"key":"'$K'","egls":["eglisea"],"since":0,"kinds":["bk"]}' | cut -c1-260
echo "S3 écrasement (u forgé)"; p push '{"key":"'$K'","items":[{"k":"bk","id":"sonde_bk_a_0","u":999999999999999,"a":"eglisea","b":"","body":"{\"d\":\"FORGE\"}"}]}'; q "select 'base ->',left(body,30) from relay_items where id='sonde_bk_a_0'"
echo "S4 suppression"; p push '{"key":"'$K'","items":[{"k":"bk","id":"sonde_bk_a_0","u":999999999999999,"a":"eglisea","b":"","del":1}]}'; q "select 'base -> del=',del from relay_items where id='sonde_bk_a_0'"
echo "S5 message légitime (chat) église A→B, puis détournement par un porteur de clé"; p push '{"key":"'$K'","items":[{"k":"chat","id":"sonde_chat_1","u":100,"a":"eglisea","b":"eglise b","body":"{\"t\":\"bonjour\"}"}]}'; p push '{"key":"'$K'","items":[{"k":"chat","id":"sonde_chat_1","u":200,"a":"eglisea","b":"eglise b","body":"{\"t\":\"MESSAGE FALSIFIE\"}"}]}'; q "select 'base ->',left(body,40) from relay_items where id='sonde_chat_1'"
echo "S6 lecture d'une église tierce 'eglise c' (aucun lien) : liste"; p pull '{"key":"'$K'","egls":["eglise b"],"since":0}' | cut -c1-200
echo "S7 sans clé"; p pull '{"egls":["eglisea"]}'
echo "S8 mauvaise clé"; p pull '{"key":"mauvaise-cle-123456","egls":["eglisea"]}'
q "delete from relay_items where id like 'sonde_%'" >/dev/null; echo "nettoyage: $(q "select count(*) from relay_items where id like 'sonde_%'") ligne(s) de sonde restante(s)"
