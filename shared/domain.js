export const transitions = Object.freeze({
 open:['acknowledged'],acknowledged:['investigating'],investigating:['mitigated'],
 mitigated:['monitoring','investigating'],monitoring:['resolved','investigating'],resolved:['open']
});
export const severities=['P1','P2','P3','P4'];
