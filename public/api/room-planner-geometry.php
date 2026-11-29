<?php
declare(strict_types=1);
function room_planner_outline(array $plan):array{return $plan['outline']??[['x'=>0,'y'=>0],['x'=>$plan['width'],'y'=>0],['x'=>$plan['width'],'y'=>$plan['length']],['x'=>0,'y'=>$plan['length']]];}
function room_planner_cross(array $a,array $b,array $p):float{return ($b['x']-$a['x'])*($p['y']-$a['y'])-($b['y']-$a['y'])*($p['x']-$a['x']);}
function room_planner_on_edge(array $p,array $a,array $b):bool{return abs(room_planner_cross($a,$b,$p))<1e-7&&$p['x']>=min($a['x'],$b['x'])-1e-7&&$p['x']<=max($a['x'],$b['x'])+1e-7&&$p['y']>=min($a['y'],$b['y'])-1e-7&&$p['y']<=max($a['y'],$b['y'])+1e-7;}
function room_planner_contains(array $polygon,array $p):bool{$inside=false;$n=count($polygon);for($i=0,$j=$n-1;$i<$n;$j=$i++){$a=$polygon[$j];$b=$polygon[$i];if(room_planner_on_edge($p,$a,$b))return true;if(($a['y']>$p['y'])!==($b['y']>$p['y'])&&$p['x']<($b['x']-$a['x'])*($p['y']-$a['y'])/($b['y']-$a['y'])+$a['x'])$inside=!$inside;}return $inside;}
function room_planner_valid_outline(array $polygon):bool{
 $n=count($polygon);if($n<3||$n>128)return false;$area=0;
 for($i=0;$i<$n;$i++){$a=$polygon[$i];$b=$polygon[($i+1)%$n];$area+=$a['x']*$b['y']-$b['x']*$a['y'];if(hypot($a['x']-$b['x'],$a['y']-$b['y'])<.001)return false;
 for($j=$i+1;$j<$n;$j++){if($j===$i+1||($i===0&&$j===$n-1))continue;$c=$polygon[$j];$d=$polygon[($j+1)%$n];if((room_planner_cross($a,$b,$c)*room_planner_cross($a,$b,$d)<0&&room_planner_cross($c,$d,$a)*room_planner_cross($c,$d,$b)<0)||room_planner_on_edge($c,$a,$b)||room_planner_on_edge($d,$a,$b)||room_planner_on_edge($a,$c,$d)||room_planner_on_edge($b,$c,$d))return false;}}
 return abs($area)/2>.1;
}
function room_planner_sight(array $plan,array $from,array $to):bool{
 $polygon=room_planner_outline($plan);if(!room_planner_contains($polygon,$from)||!room_planner_contains($polygon,$to))return false;
 $dx=$to['x']-$from['x'];$dy=$to['y']-$from['y'];$cuts=[0,1];
 foreach($polygon as $i=>$a){$b=$polygon[($i+1)%count($polygon)];$ex=$b['x']-$a['x'];$ey=$b['y']-$a['y'];$den=$dx*$ey-$dy*$ex;if(abs($den)<1e-9)continue;$t=(($a['x']-$from['x'])*$ey-($a['y']-$from['y'])*$ex)/$den;$u=(($a['x']-$from['x'])*$dy-($a['y']-$from['y'])*$dx)/$den;if($t>0&&$t<1&&$u>=0&&$u<=1)$cuts[]=$t;}
 sort($cuts);for($i=1;$i<count($cuts);$i++){$t=($cuts[$i]+$cuts[$i-1])/2;if(!room_planner_contains($polygon,['x'=>$from['x']+$dx*$t,'y'=>$from['y']+$dy*$t]))return false;}return true;
}
function room_planner_polygon_ray(array $plan,float $angle):array{
 $from=$plan['camera'];$dx=sin($angle);$dy=cos($angle);$polygon=room_planner_outline($plan);$closest=INF;
 foreach($polygon as $i=>$a){$b=$polygon[($i+1)%count($polygon)];$ex=$b['x']-$a['x'];$ey=$b['y']-$a['y'];$den=$dx*$ey-$dy*$ex;if(abs($den)<1e-9)continue;$t=(($a['x']-$from['x'])*$ey-($a['y']-$from['y'])*$ex)/$den;$u=(($a['x']-$from['x'])*$dy-($a['y']-$from['y'])*$dx)/$den;if($t>1e-7&&$u>=0&&$u<=1)$closest=min($closest,$t);}
 if(!is_finite($closest))$closest=0;return ['x'=>$from['x']+$dx*$closest,'y'=>$from['y']+$dy*$closest];
}
