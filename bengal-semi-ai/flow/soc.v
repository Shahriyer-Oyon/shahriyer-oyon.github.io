// Bengal Semi | Delta-8 demonstration system, synchronous reset
// Opcodes (high nibble) 1 load, 2 store, 3 add immediate, 4 jump.
// Memory map 0..3 scratch RAM, 8 sample, 9 GPIO, A threshold, B timer.
// The ROM copies each ADC sample via RAM to GPIO, then loops.
// IRQ and PWM run independently. External samples must be synchronous.
module delta8(input wire clk, input wire rst, input wire [7:0] sample,
              output reg [7:0] gpio, output wire irq, output wire pwm);
  reg [7:0] ram[0:3];
  reg [7:0] acc, timer, threshold;
  reg [2:0] pc;
  reg [7:0] instruction;
  always @* begin
    case (pc)
      0: instruction = 8'h18;
      1: instruction = 8'h20;
      2: instruction = 8'h31;
      3: instruction = 8'h21;
      4: instruction = 8'h10;
      5: instruction = 8'h29;
      6: instruction = 8'h11;
      7: instruction = 8'h40;
    endcase
  end
  wire [3:0] addr = instruction[3:0];
  wire [7:0] bus_data = addr == 8 ? sample :
                        addr == 9 ? gpio :
                        addr == 10 ? threshold :
                        addr == 11 ? timer : ram[addr[1:0]];
  assign irq = sample >= threshold;
  assign pwm = timer < gpio;
  always @(posedge clk) begin
    if (rst) begin
      pc <= 0; acc <= 0; gpio <= 0; timer <= 0; threshold <= 128;
      ram[0] <= 0; ram[1] <= 0; ram[2] <= 0; ram[3] <= 0;
    end else begin
      timer <= timer + 1'b1;
      pc <= pc + 1'b1;
      case (instruction[7:4])
        1: acc <= bus_data;
        2: if (addr < 4) ram[addr[1:0]] <= acc;
           else if (addr == 9) gpio <= acc;
           else if (addr == 10) threshold <= acc;
        3: acc <= acc + {4'd0,addr};
        4: pc <= addr[2:0];
        default: pc <= 0;
      endcase
    end
  end
endmodule
