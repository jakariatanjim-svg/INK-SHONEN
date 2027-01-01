type StepState = { contact: boolean; progress: number; duration: number };

/** One shared alternating clock; a correction can never independently launch both legs. */
export class StepScheduler {
  private next=0;
  private pending=0;
  private moving=false;
  private sign=0;
  private corrective=false;

  reset(): void { this.next=0;this.pending=0;this.moving=false;this.sign=0;this.corrective=false; }

  advance(
    cycles: number,active: boolean,velocity: number,running: number,
    feet: StepState[],trailing: number,urgent: boolean[],turning: boolean,
  ): {index: number;corrective: boolean} | null {
    if (!active) {
      this.moving=false;this.pending=0;this.corrective=false;
      return null;
    }
    const sign=Math.sign(velocity),reversing=this.sign!==0&&sign!==this.sign;
    if (!this.moving) {
      const airborne=feet.findIndex((foot)=>!foot.contact);
      this.next=airborne>=0?1-airborne:trailing;
      this.pending=1;this.corrective=true;
    }
    this.moving=true;this.sign=sign;
    this.pending=Math.min(1.1,this.pending+cycles*2);
    if (reversing||urgent[this.next]) {
      this.pending=Math.max(1,this.pending);this.corrective=true;
    }
    if (this.pending<1||!feet[this.next].contact) return null;
    const other=feet[1-this.next];
    if (!other.contact) {
      // Jog flight is a short overlap at the end of the opposite recovery, never a hop.
      const shortFlight=running>.8&&!turning&&!reversing&&other.progress>.90;
      if (!shortFlight) {
        if (urgent[this.next]||turning||reversing) {
          other.duration=Math.min(other.duration,.09/Math.max(.05,1-other.progress));
        }
        return null;
      }
    }
    const index=this.next;
    this.next=1-index;
    this.pending=Math.max(0,this.pending-1);
    const corrective=this.corrective||turning;
    this.corrective=false;
    return {index,corrective};
  }
}
