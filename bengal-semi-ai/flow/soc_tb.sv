`timescale 1ns/1ps
module tb;
  reg clk=0, rst=1;
  reg [7:0] sample;
  wire [7:0] gpio;
  wire irq,pwm;
  delta8 dut(.*);
  integer n;
  reg [7:0] expected,latched;
  initial begin
    sample=0; expected=0; latched=0;
    #5; clk=1; #5; clk=0; rst=0;
    for (n=0;n<2048;n=n+1) begin
      sample = 8'((n/8)*37+(n%8)*5);
      if (n%8==0) latched=sample;
      if (n%8==5) expected=latched;
      #5; clk=1; #5;
      if (gpio!==expected || irq!==sample[7] || pwm!==(8'(n+1)<expected))
        $fatal(1,"Output mismatch at cycle %0d",n);
      if (n%8==6 && dut.acc!==latched+8'd1) $fatal(1,"ALU or RAM mismatch");
      clk=0;
    end
    $display("PASS Delta-8 2048 cycles");
    $finish;
  end
endmodule
