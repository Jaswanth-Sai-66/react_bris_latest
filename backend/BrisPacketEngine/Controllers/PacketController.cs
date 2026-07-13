using BrisPacketEngine.Models;
using BrisPacketEngine.Services;
using Microsoft.AspNetCore.Mvc;

namespace BrisPacketEngine.Controllers
{
    [ApiController]
    [Route("api/packet")]
    public class PacketController : ControllerBase
    {
        [HttpPost("route")]
        public IActionResult GenerateRoute([FromBody] RoutePacketRequest req)
        {
            var packet = PacketBuilder.GenerateRoutePacket(req);
            return Ok(new PacketResponse { PacketType = "route", Length = packet.Length, Base64Packet = Convert.ToBase64String(packet) });
        }
        [HttpPost("slogan")]
        public IActionResult GenerateSlogan([FromBody] SloganPacketRequest req)
        {
            var packet = PacketBuilder.GenerateSloganPacket(req);
            return Ok(new PacketResponse { PacketType = "slogan", Length = packet.Length, Base64Packet = Convert.ToBase64String(packet) });
        }
        [HttpPost("current")]
        public IActionResult GenerateCurrent([FromBody] CurPacketRequest req)
        {
            var packet = PacketBuilder.GenerateCurPacket(req);
            return Ok(new PacketResponse { PacketType = "current", Length = packet.Length, Base64Packet = Convert.ToBase64String(packet) });
        }
        [HttpPost("validate")]
        public IActionResult Validate([FromBody] ValidateRequest req)
        {
            var result = PacketBuilder.ValidatePackets(req.HexPacket1, req.HexPacket2);
            return Ok(result);
        }
        [HttpPost("export")]
        public IActionResult GenerateExport([FromBody] BulkExportRequest? req, [FromQuery] bool diagnostics = false)
        {
            try
            {
                // === DIAGNOSTIC: Log ALL received data for comparison ===
                Console.WriteLine("========================================");
                Console.WriteLine("[.NET PacketEngine] BULK EXPORT DIAGNOSTICS");
                Console.WriteLine("[.NET PacketEngine] Routes count: " + (req?.Routes?.Count ?? 0));
                Console.WriteLine("[.NET PacketEngine] Stops count: " + (req?.Stops?.Count ?? 0));
                Console.WriteLine("[.NET PacketEngine] Slogans count: " + (req?.Slogans?.Count ?? 0));

                if (req?.Routes != null)
                {
                    for (int i = 0; i < req.Routes.Count; i++)
                    {
                        var r = req.Routes[i];
                        Console.WriteLine($"[.NET PacketEngine] Route[{i}] RouteName=\"{r.RouteName}\" RouteNo=\"{r.RouteNo}\" SrcName=\"{r.SrcName}\" DesName=\"{r.DesName}\" ViaName=\"{r.ViaName}\"");
                        Console.WriteLine($"[.NET PacketEngine] Route[{i}] Reg1SrcName=\"{r.Reg1SrcName}\" Reg1DesName=\"{r.Reg1DesName}\" Reg1ViaName=\"{r.Reg1ViaName}\"");
                        Console.WriteLine($"[.NET PacketEngine] Route[{i}] Reg2SrcName=\"{r.Reg2SrcName}\" Reg2DesName=\"{r.Reg2DesName}\" Reg2ViaName=\"{r.Reg2ViaName}\"");
                        Console.WriteLine($"[.NET PacketEngine] Route[{i}] DataSave={r.DataSave} SrcDesViaType={r.SrcDesViaType}");
                    }
                }

                if (req?.Stops != null)
                {
                    for (int i = 0; i < req.Stops.Count; i++)
                    {
                        var s = req.Stops[i];
                        Console.WriteLine($"[.NET PacketEngine] Stop[{i}] StopName=\"{s.StopName}\" Reg1=\"{s.Reg1StopName}\" Reg2=\"{s.Reg2StopName}\" FileName=\"{s.FileName}\"");
                    }
                }

                if (req?.BoardSettings?.Front != null)
                {
                    var f = req.BoardSettings.Front;
                    Console.WriteLine($"[.NET PacketEngine] BoardSettings.Front ChkEnglish={f.ChkEnglish} ChkReg1={f.ChkReg1} ChkReg2={f.ChkReg2}");
                    Console.WriteLine($"[.NET PacketEngine] BoardSettings.Front RouteFont={f.RouteFont} RoutePos={f.RoutePos} RouteSpeed={f.RouteSpeed}");
                    Console.WriteLine($"[.NET PacketEngine] BoardSettings.Front SrcFont={f.SrcFont} SrcPos={f.SrcPos} SrcSpeed={f.SrcSpeed}");
                    Console.WriteLine($"[.NET PacketEngine] BoardSettings.Front DesFont={f.DesFont} DesPos={f.DesPos} DesSpeed={f.DesSpeed}");
                    Console.WriteLine($"[.NET PacketEngine] BoardSettings.Front ViaFont={f.ViaFont} ViaPos={f.ViaPos} ViaSpeed={f.ViaSpeed}");
                }
                if (req?.BoardSettings?.Side != null)
                {
                    var s = req.BoardSettings.Side;
                    Console.WriteLine($"[.NET PacketEngine] BoardSettings.Side ChkEnglish={s.ChkEnglish} ChkReg1={s.ChkReg1} ChkReg2={s.ChkReg2}");
                }
                if (req?.BoardSettings?.Rear != null)
                {
                    var r = req.BoardSettings.Rear;
                    Console.WriteLine($"[.NET PacketEngine] BoardSettings.Rear ChkEnglish={r.ChkEnglish} ChkReg1={r.ChkReg1} ChkReg2={r.ChkReg2}");
                }
                Console.WriteLine("========================================");

                if (req == null)
                {
                    return BadRequest(new { error = "Request body is null" });
                }
                if (req.Routes == null || req.Routes.Count == 0)
                {
                    return BadRequest(new { error = "Routes array is empty" });
                }

                // If diagnostics mode, echo back received data without generating packets
                if (diagnostics)
                {
                    return Ok(new
                    {
                        Diagnostics = true,
                        Engine = "BrisPacketEngine",
                        ReceivedData = req,
                        Message = "This is the data received by .NET engine. Compare with React BRIS diagnostic endpoint."
                    });
                }

                var result = PacketBuilder.GenerateBulkExport(req);
                Console.WriteLine("[.NET PacketEngine] EXPORT SUCCESS - Files: " + result.Files.Count);
                foreach (var f in result.Files)
                {
                    Console.WriteLine("[.NET PacketEngine] File: " + f.Name + " size=" + (string.IsNullOrEmpty(f.Base64Data) ? 0 : f.Base64Data.Length));
                }
                return Ok(result);
            }
            catch (Exception ex)
            {
                Console.WriteLine("[.NET PacketEngine] EXPORT EXCEPTION: " + ex.GetType().Name + ": " + ex.Message);
                if (diagnostics)
                {
                    return Ok(new
                    {
                        Diagnostics = true,
                        Engine = "BrisPacketEngine",
                        ReceivedData = req,
                        Error = ex.Message,
                    });
                }
                return BadRequest(new { error = ex.Message, type = ex.GetType().Name });
            }
        }
        [HttpGet("health")]
        public IActionResult Health()
        {
            Console.WriteLine("[.NET PacketEngine] Health check OK");
            return Ok(new { status = "ok", engine = "BrisPacketEngine" });
        }

        [HttpGet("diagnostics/{groupId}/{routeName}")]
        public IActionResult GetDiagnostics(string groupId, string routeName)
        {
            // This endpoint echoes back diagnostic info so the user can compare
            // the data received by .NET engine vs React BRIS
            return Ok(new
            {
                engine = "BrisPacketEngine",
                groupId,
                routeName,
                message = "Use POST /api/packet/export with the same request body to see the full diagnostic echo",
                note = "The .NET engine logs received data on each export call. Check console output for: [.NET PacketEngine] Route[0] SrcName/Reg1SrcName etc."
            });
        }
    }
    public class ValidateRequest
    {
        public string HexPacket1 { get; set; } = "";
        public string HexPacket2 { get; set; } = "";
    }
}
