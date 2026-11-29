<?php
declare(strict_types=1);
require_once __DIR__ . '/room-planner-config.php';
require_once __DIR__ . '/room-planner-geometry.php';
ini_set('display_errors', '0');
session_name('slt_room_planner');
session_set_cookie_params(['lifetime'=>0,'path'=>'/api','secure'=>isset($_SERVER['HTTPS'])&&$_SERVER['HTTPS']!=='off','httponly'=>true,'samesite'=>'Lax']);
session_start();
header('Content-Type: application/json; charset=utf-8');header('Cache-Control: no-store');header('X-Content-Type-Options: nosniff');
function import_reply(array $data,int $status=200):never{http_response_code($status);echo json_encode($data,JSON_THROW_ON_ERROR);exit;}
if(($_SERVER['REQUEST_METHOD']??'')!=='POST')import_reply(['success'=>false,'error'=>'Nur POST erlaubt.'],405);
$csrf=$_SERVER['HTTP_X_CSRF_TOKEN']??'';
if(!isset($_SESSION['planner_csrf'])||!hash_equals($_SESSION['planner_csrf'],$csrf))import_reply(['success'=>false,'error'=>'Sitzungsprüfung fehlt. Seite neu laden.'],403);
if((int)($_SERVER['CONTENT_LENGTH']??0)>25000000)import_reply(['success'=>false,'error'=>'DWG überschreitet 25 MB.'],413);
if(($_SERVER['CONTENT_TYPE']??'')!=='application/octet-stream')import_reply(['success'=>false,'error'=>'Binäres DWG erforderlich.'],415);
$work=null;
try{
 $binary=room_planner_setting('SLT_PLANNER_DWGREAD');
 if(!is_string($binary)||!str_starts_with($binary,'/')||!is_executable($binary)||!function_exists('proc_open'))import_reply(['success'=>false,'error'=>'Privater DWG-Konverter nicht eingerichtet.'],503);
 $bytes=file_get_contents('php://input',false,null,0,25000001);
 if($bytes===false||strlen($bytes)>25000000)import_reply(['success'=>false,'error'=>'DWG überschreitet 25 MB.'],413);
 $version=substr($bytes,0,6);
 if(!in_array($version,['AC1014','AC1015','AC1018','AC1021','AC1024','AC1027','AC1032'],true)||strlen($bytes)<128)import_reply(['success'=>false,'error'=>'Kein unterstütztes binäres DWG (R14–2018).'],422);
 $work=sys_get_temp_dir().'/slt-dwg-'.bin2hex(random_bytes(16));
 if(!mkdir($work,0700))throw new RuntimeException('temp');
 $path=$work.'/input.dwg';if(file_put_contents($path,$bytes,LOCK_EX)!==strlen($bytes)||!chmod($path,0600))throw new RuntimeException('write');unset($bytes);
 $process=proc_open([$binary,'-O','JSON','-o',$work.'/decoded.json',$path],[0=>['pipe','r'],1=>['pipe','w'],2=>['pipe','w']],$pipes,$work,['PATH'=>'/usr/bin:/bin','LANG'=>'C']);
 if(!is_resource($process))throw new RuntimeException('process');
 fclose($pipes[0]);stream_set_blocking($pipes[1],false);stream_set_blocking($pipes[2],false);
 $start=microtime(true);$failed=false;
 do{$status=proc_get_status($process);stream_get_contents($pipes[1]);stream_get_contents($pipes[2]);if(!$status['running'])break;if(microtime(true)-$start>20||(is_file($work.'/decoded.json')&&filesize($work.'/decoded.json')>20000000)){$failed=true;proc_terminate($process,9);break;}usleep(20000);}while(true);
 fclose($pipes[1]);fclose($pipes[2]);$exit=proc_close($process);
 if($failed||($exit!==0&&($status['exitcode']??-1)!==0)||!is_file($work.'/decoded.json'))throw new RuntimeException('decode');
 $json=file_get_contents($work.'/decoded.json');if($json===false||strlen($json)>20000000)throw new RuntimeException('large');
 $db=json_decode($json,true,64,JSON_THROW_ON_ERROR);$raw=[];$lines=[];$skipped=0;
 $convert=static function(array $point):array{if(!isset($point[0],$point[1])||!is_numeric($point[0])||!is_numeric($point[1])||!is_finite((float)$point[0])||!is_finite((float)$point[1]))throw new RuntimeException('point');return ['x'=>(float)$point[0],'y'=>(float)$point[1]];};
 foreach($db['OBJECTS']??[] as $object){
  if(($object['entmode']??2)!==2||($object['invisible']??0))continue;
  if(($object['type']??null)===77){
   if(count($object['points']??[])>128||array_filter($object['bulges']??[],static fn($v)=>abs((float)$v)>0.000001)){ $skipped++;continue; }
   $p=array_map($convert,$object['points']??[]);
   if(count($p)>3&&hypot($p[0]['x']-$p[count($p)-1]['x'],$p[0]['y']-$p[count($p)-1]['y'])<0.00001){array_pop($p);$raw[]=$p;}
   elseif((($object['flag']??0)&512)||(($object['flag']??0)&1)){$raw[]=$p;}
   else $skipped++;
  }elseif(($object['type']??null)===19){$lines[]=[$convert($object['start']),$convert($object['end'])];}
  elseif(isset($object['entity']))$skipped++;
 }
 // Closed degree-two line chains only: branches/crossings are never guessed into rooms.
 while($lines){$edge=array_pop($lines);$p=$edge;$closed=false;for($step=0;$step<128;$step++){$end=$p[count($p)-1];if(count($p)>3&&hypot($end['x']-$p[0]['x'],$end['y']-$p[0]['y'])<0.00001){array_pop($p);$closed=true;break;}$matches=[];foreach($lines as $i=>$line)foreach([0,1] as $j)if(hypot($line[$j]['x']-$end['x'],$line[$j]['y']-$end['y'])<0.00001)$matches[]=[$i,$j];if(count($matches)!==1)break;[$i,$j]=$matches[0];$p[]=$lines[$i][1-$j];unset($lines[$i]);}if($closed)$raw[]=$p;else $skipped++;}
 $rooms=[];$all=[];foreach($raw as $p){if(!room_planner_valid_outline($p)){ $skipped++;continue; }$rooms[]=['points'=>$p];$all=array_merge($all,$p);if(count($rooms)>=30)break;}
 if(!$rooms)throw new RuntimeException('no contours');
 // CAD Y points up; browser Y points down. Keep lengths and angles, never replace concave paths.
 $minX=min(array_column($all,'x'));$maxY=max(array_column($all,'y'));
 foreach($rooms as &$room)foreach($room['points'] as &$p){$p=['x'=>$p['x']-$minX,'y'=>$maxY-$p['y']];}unset($room,$p);
 $units=(int)($db['HEADER']['INSUNITS']??0);$unitScale=[4=>0.001,5=>0.01,6=>1.0,7=>1000.0][$units]??null;
 $result=['success'=>true,'rooms'=>$rooms,'unitScale'=>$unitScale,'version'=>$version,'skippedObjects'=>$skipped];
}catch(Throwable){$result=['success'=>false,'error'=>'DWG konnte nicht sicher als geschlossene Raumkonturen dekodiert werden. Datei/Version prüfen; kein Rechteckersatz erzeugt.'];}
finally{if($work!==null){foreach(glob($work.'/*')?:[] as $p)if(is_file($p))unlink($p);rmdir($work);}}
import_reply($result,$result['success']?200:422);
