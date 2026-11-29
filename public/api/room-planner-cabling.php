<?php
declare(strict_types=1);
/** Product-dependent requirements, never an invented cable route or guaranteed length. */
function room_planner_cabling(array $plan): array {
    $lines=[
        'Display / Front: 230 V; HDMI/USB-C von Videobar oder Raum-PC nach Geraet; LAN bei Bedarf. Signalweg und Aufloesung bestaetigen.',
        $plan['cameraId']==='aver-cam520-pro3' ? 'Kamera: USB zum Raum-PC; Versorgung und LAN-Steuerung nach Hersteller. USB-Laengen und freigegebene Extender pruefen.' : 'Videobar: Versorgung, LAN und Bildsignal zum Display; USB/BYOM nur im gewaehlten Betriebsmodus. Signalgrenzen pruefen.',
    ];
    if ($plan['touchPanel']??false) $lines[]='Touchpanel am Tisch: LAN/Steuerverbindung; PoE oder separate Versorgung nach Panel. Plattformfreigabe, Zugentlastung und Leitung ueber Tischbein/Bodentank pruefen.';
    if ($plan['tableConnection']??false) $lines[]='Tischanschlussfeld: 230 V, HDMI und/oder USB-C fuer Praesentation/BYOM; LAN bei Bedarf. Module, Ladeleistung und Umschaltung festlegen; Netz/Signal getrennt, Elektrofachbetrieb.';
    if ($plan['microphoneId']==='shure-mxa920') $lines[]='MXA920: Netzwerk fuer Audio und PoE nach Geraete-/Switchfreigabe; DSP/AEC zur UC-Audiokette. PoE-Budget, Dante, VLAN/QoS und USB-Schnittstelle bestaetigen.';
    if (in_array($plan['speakerId'],['yamaha-vxc4','front-column','front-point'],true)) $lines[]=count($plan['speakers']).' externe Lautsprecherpositionen: Leitungen vom Verstaerker/DSP; Endstufenversorgung. Impedanz/100-V-System, Leistung, Querschnitt und Brandschutz nach Produkt/Kabelweg auslegen.';
    $lines[]='Kabelwege: Front-Tisch, Front-Decke und Technikstandort vor Ort aufnehmen; Leerrohre/Bodentank, Netzwerkports und Stromkreise pruefen. Keine ermittelten Kabellaengen: Trassen nicht bestaetigt; Reserven, Biegeradien, Brandschotts und Wartungszugang fachlich festlegen.';
    return $lines;
}
