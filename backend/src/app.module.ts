import {Body,Controller,Get,HttpCode,Module,Patch,Post,Req,UseGuards} from '@nestjs/common';
import {AuthGuard,AuthModule,AuthRequest} from './auth.module';
import {AiModule} from './ai.module';
import {PaymentsModule} from './payments.module';
import {GoogleModule} from './google.module';
import {AdminModule} from './admin.module';
import {FriendsModule} from './friends.module';
import {ProgressService} from './progress.service';
@Controller('progress/demo') @UseGuards(AuthGuard)
class ProgressController {
 constructor(private service:ProgressService){}
 @Get() get(@Req()r:AuthRequest){return this.service.get(r.user.id);}
 @Patch() edit(@Req()r:AuthRequest,@Body()b:unknown){return this.service.edit(r.user.id,b);}
 @Post('complete') @HttpCode(200) finish(@Req()r:AuthRequest,@Body()b:unknown){return this.service.finish(r.user.id,b);}
 @Post('challenge') @HttpCode(200) challenge(@Req()r:AuthRequest){return this.service.challenge(r.user.id);}
}
@Controller('health')class HealthController{constructor(private service:ProgressService){}@Get() get(){return this.service.health();}}
@Module({imports:[AuthModule,GoogleModule,AiModule,AdminModule,FriendsModule,PaymentsModule],controllers:[ProgressController,HealthController],providers:[ProgressService]})
export class AppModule{}
